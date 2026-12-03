import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tagihan } from './entities/tagihan.entity.js';
import { StatusTagihan } from './enums/status-tagihan.enum.js';

@Injectable()
export class TagihanService {
  constructor(
    @InjectRepository(Tagihan)
    private readonly tagihanRepository: Repository<Tagihan>,
  ) {}

  async findAll(): Promise<Tagihan[]> {
    return await this.tagihanRepository.find({
      relations: { rekamMedis: { janjiTemu: { pasien: true } } },
      order: { dibuatPada: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Tagihan> {
    const tagihan = await this.tagihanRepository.findOne({
      where: { id },
      relations: { detail: { obat: true }, rekamMedis: { janjiTemu: { pasien: true } } },
    });
    if (!tagihan) {
      throw new NotFoundException(`Tagihan ${id} tidak ditemukan`);
    }
    return tagihan;
  }

  // Menandai tagihan LUNAS. Satu UPDATE bersyarat (hanya jika masih BELUM_BAYAR),
  // sehingga jika diklik dua kali bersamaan, hanya satu yang berhasil.
  async bayar(id: string): Promise<Tagihan> {
    await this.findOne(id);
    const hasil = await this.tagihanRepository.update(
      { id, status: StatusTagihan.BELUM_BAYAR },
      { status: StatusTagihan.LUNAS },
    );
    if (hasil.affected !== 1) {
      throw new ConflictException('Tagihan ini sudah lunas');
    }
    return await this.findOne(id);
  }
}
