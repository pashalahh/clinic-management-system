import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ObatService } from './obat.service.js';
import { ObatController } from './obat.controller.js';
import { Obat } from './entities/obat.entity.js';
import { TagihanDetail } from '../tagihan/entities/tagihan-detail.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Obat, TagihanDetail])],
  controllers: [ObatController],
  providers: [ObatService],
})
export class ObatModule {}
