import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Obat } from './entities/obat.entity.js';
import { TagihanDetail } from '../tagihan/entities/tagihan-detail.entity.js';
import { CreateObatDto } from './dto/create-obat.dto.js';
import { UpdateObatDto } from './dto/update-obat.dto.js';

@Injectable()
export class ObatService {
  constructor(
    @InjectRepository(Obat)
    private readonly obatRepository: Repository<Obat>,
    @InjectRepository(TagihanDetail)
    private readonly tagihanDetailRepository: Repository<TagihanDetail>,
  ) {}

  private async namaUnik(nama: string, idSendiri?: string): Promise<void> {
    const ada = await this.obatRepository.findOneBy({ namaObat: nama });
    if (ada && ada.id !== idSendiri) {
      throw new ConflictException(`Obat dengan nama "${nama}" sudah ada`);
    }
  }

  async create(dto: CreateObatDto): Promise<Obat> {
    await this.namaUnik(dto.namaObat);
    const obatBaru = this.obatRepository.create(dto);
    return await this.obatRepository.save(obatBaru);
  }

  async findAll(): Promise<Obat[]> {
    return await this.obatRepository.find({ order: { namaObat: 'ASC' } });
  }

  async findOne(id: string): Promise<Obat> {
    const obat = await this.obatRepository.findOneBy({ id });
    if (!obat) {
      throw new NotFoundException(`Obat ${id} tidak ditemukan`);
    }
    return obat;
  }

  async update(id: string, dto: UpdateObatDto): Promise<Obat> {
    const obat = await this.findOne(id);
    if (dto.namaObat) {
      await this.namaUnik(dto.namaObat, id);
    }
    this.obatRepository.merge(obat, dto);
    return await this.obatRepository.save(obat);
  }

  async remove(id: string): Promise<{ message: string; idTerhapus: string }> {
    await this.findOne(id);

    // Konflik relasi: obat sudah pernah dipakai di tagihan
    const jumlahDipakai = await this.tagihanDetailRepository.countBy({ obatId: id });
    if (jumlahDipakai > 0) {
      throw new ConflictException(
        'Obat tidak dapat dihapus karena sudah dipakai di tagihan. Nonaktifkan obat dengan statusAktif = false',
      );
    }

    await this.obatRepository.delete(id);
    return { message: `Obat ${id} berhasil dihapus`, idTerhapus: id };
  }
}
