import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { RekamMedis } from './entities/rekam-medis.entity.js';
import { JanjiTemu } from '../janji-temu/entities/janji-temu.entity.js';
import { Obat } from '../obat/entities/obat.entity.js';
import { Tagihan } from '../tagihan/entities/tagihan.entity.js';
import { TagihanDetail } from '../tagihan/entities/tagihan-detail.entity.js';
import { StatusTagihan } from '../tagihan/enums/status-tagihan.enum.js';
import { CreateRekamMedisDto, ItemResepDto } from './dto/create-rekam-medi.dto.js';
import { UpdateRekamMedisDto } from './dto/update-rekam-medis.dto.js';
import { StatusJanjiTemu } from '../janji-temu/enums/status-janji-temu.enum.js';
import { buatNomorTagihan } from '../common/utils/buat-kode.js';
import { bacaPelanggaranUnik, bulatkanUang } from '../common/utils/database-error.js';

@Injectable()
export class RekamMedisService {
  constructor(
    @InjectRepository(RekamMedis)
    private readonly rekamMedisRepository: Repository<RekamMedis>,
    // DataSource dipakai untuk membuat transaksi database
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // Menggabungkan obat yang sama (jika dikirim dua kali) lalu mengurutkan berdasarkan id.
  // Urutan yang selalu sama = mengurangi risiko DEADLOCK (dua transaksi saling menunggu).
  private rapikanResep(resep: ItemResepDto[] = []): ItemResepDto[] {
    const peta = new Map<string, number>();
    for (const item of resep) {
      peta.set(item.obatId, (peta.get(item.obatId) ?? 0) + item.jumlah);
    }
    return [...peta.entries()]
      .map(([obatId, jumlah]) => ({ obatId, jumlah }))
      .sort((a, b) => a.obatId.localeCompare(b.obatId));
  }

  // Mengunci baris janji temu selama transaksi berjalan (SELECT ... FOR UPDATE).
  // Request lain untuk janji temu yang sama harus MENUNGGU sampai transaksi ini selesai.
  private async kunciJanjiTemu(manager: EntityManager, id: string): Promise<JanjiTemu | null> {
    return await manager
      .createQueryBuilder(JanjiTemu, 'janji')
      .setLock('pessimistic_write')
      .where('janji.id = :id', { id })
      .getOne();
  }

  // Memproses resep: potong stok (atomik) -> simpan detail -> hitung total
  private async prosesResep(manager: EntityManager, tagihan: Tagihan, resep: ItemResepDto[]): Promise<number> {
    let total = 0;

    for (const item of resep) {
      const obat = await manager.findOne(Obat, { where: { id: item.obatId } });
      if (!obat) {
        throw new NotFoundException(`Obat ${item.obatId} tidak ditemukan`);
      }
      if (!obat.statusAktif) {
        throw new BadRequestException(`Obat "${obat.namaObat}" sedang tidak aktif`);
      }

      // Cek stok + kurangi stok dalam SATU perintah UPDATE (atomic update).
      // Jika stok kurang, WHERE tidak cocok -> affected = 0 -> kita lempar error -> ROLLBACK.
      const hasilStok = await manager
        .createQueryBuilder()
        .update(Obat)
        .set({ stok: () => '"stok" - :jumlah' })
        .where('id = :obatId', { obatId: item.obatId })
        .andWhere('stok >= :jumlah')
        .setParameters({ jumlah: item.jumlah })
        .execute();

      if (hasilStok.affected !== 1) {
        throw new BadRequestException(
          `Stok obat "${obat.namaObat}" tidak mencukupi (diminta ${item.jumlah})`,
        );
      }

      const subtotal = bulatkanUang(obat.harga * item.jumlah);
      total += subtotal;

      await manager.save(
        manager.create(TagihanDetail, {
          tagihanId: tagihan.id,
          obatId: obat.id,
          jumlah: item.jumlah,
          harga: obat.harga,
          subtotal,
        }),
      );
    }

    return bulatkanUang(total);
  }

  async create(dto: CreateRekamMedisDto): Promise<RekamMedis> {
    const resep = this.rapikanResep(dto.resep);

    // SATU transaksi untuk semua langkah. Gagal di langkah mana pun = semuanya dibatalkan.
    // Aturan emas: di dalam callback ini HANYA pakai `manager`, jangan pakai repository biasa.
    const idRekamMedis = await this.dataSource.transaction(async (manager) => {
      // 1. Kunci janji temu, lalu baca ulang statusnya di dalam transaksi
      const janjiTemu = await this.kunciJanjiTemu(manager, dto.janjiTemuId);
      if (!janjiTemu) {
        throw new NotFoundException(`Janji temu ${dto.janjiTemuId} tidak ditemukan`);
      }

      // Aturan bisnis 1: hanya janji yang sudah DIKONFIRMASI yang boleh diperiksa
      if (janjiTemu.status !== StatusJanjiTemu.DIKONFIRMASI) {
        throw new ConflictException(
          `Rekam medis hanya dapat dibuat untuk janji temu berstatus DIKONFIRMASI (status saat ini: ${janjiTemu.status})`,
        );
      }

      // Aturan bisnis 2: satu janji temu hanya boleh punya satu rekam medis
      const sudahAda = await manager.countBy(RekamMedis, { janjiTemuId: dto.janjiTemuId });
      if (sudahAda > 0) {
        throw new ConflictException('Janji temu ini sudah memiliki rekam medis');
      }

      // 2. Simpan rekam medis
      const rekamMedis = await manager.save(
        manager.create(RekamMedis, {
          janjiTemuId: dto.janjiTemuId,
          catatanKunjungan: dto.catatanKunjungan,
          tindakan: dto.tindakan ?? null,
        }),
      );

      // 3. Jika ada resep: buat tagihan, potong stok, simpan detail, isi total
      if (resep.length > 0) {
        const tagihan = await manager.save(
          manager.create(Tagihan, {
            nomorTagihan: buatNomorTagihan(),
            rekamMedisId: rekamMedis.id,
            total: 0,
            status: StatusTagihan.BELUM_BAYAR,
          }),
        );
        const total = await this.prosesResep(manager, tagihan, resep);
        await manager.update(Tagihan, tagihan.id, { total });
      }

      // 4. Ubah status janji temu menjadi SELESAI
      await manager.update(JanjiTemu, janjiTemu.id, { status: StatusJanjiTemu.SELESAI });

      return rekamMedis.id;
    });

    // Dibaca SETELAH commit, supaya yang ditampilkan adalah data yang benar-benar tersimpan
    return await this.findOne(idRekamMedis);
  }

  async findAll(): Promise<RekamMedis[]> {
    return await this.rekamMedisRepository.find({
      relations: { janjiTemu: { pasien: true, dokter: true }, tagihan: true },
      order: { dibuatPada: 'DESC' },
    });
  }

  async findOne(id: string): Promise<RekamMedis> {
    const rekamMedis = await this.rekamMedisRepository.findOne({
      where: { id },
      relations: {
        janjiTemu: { pasien: true, dokter: true },
        tagihan: { detail: { obat: true } },
      },
    });
    if (!rekamMedis) {
      throw new NotFoundException(`Rekam medis ${id} tidak ditemukan`);
    }
    return rekamMedis;
  }

  async update(id: string, dto: UpdateRekamMedisDto): Promise<RekamMedis> {
    const rekamMedis = await this.rekamMedisRepository.findOneBy({ id });
    if (!rekamMedis) {
      throw new NotFoundException(`Rekam medis ${id} tidak ditemukan`);
    }
    this.rekamMedisRepository.merge(rekamMedis, dto);
    await this.rekamMedisRepository.save(rekamMedis);
    return await this.findOne(id);
  }

  // Menghapus rekam medis + mengembalikan status janji temu ke DIKONFIRMASI (satu transaksi).
  // Tanpa ini, janji temu akan "SELESAI" padahal rekam medisnya sudah tidak ada (data tidak konsisten).
  async remove(id: string): Promise<{ message: string; idTerhapus: string }> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const rekamMedis = await manager.findOne(RekamMedis, { where: { id } });
        if (!rekamMedis) {
          throw new NotFoundException(`Rekam medis ${id} tidak ditemukan`);
        }

        const janjiTemu = await this.kunciJanjiTemu(manager, rekamMedis.janjiTemuId);

        // Rekam medis yang sudah punya tagihan (stok obat sudah terpotong) tidak boleh dihapus begitu saja
        const jumlahTagihan = await manager.countBy(Tagihan, { rekamMedisId: id });
        if (jumlahTagihan > 0) {
          throw new ConflictException(
            'Rekam medis tidak dapat dihapus karena sudah memiliki tagihan obat',
          );
        }

        await manager.delete(RekamMedis, id);

        if (janjiTemu && janjiTemu.status === StatusJanjiTemu.SELESAI) {
          await manager.update(JanjiTemu, janjiTemu.id, { status: StatusJanjiTemu.DIKONFIRMASI });
        }
      });
    } catch (error) {
      if (bacaPelanggaranUnik(error)) {
        throw new ConflictException('Terjadi bentrok data, silakan coba lagi');
      }
      throw error;
    }
    return { message: `Rekam medis ${id} berhasil dihapus`, idTerhapus: id };
  }
}
