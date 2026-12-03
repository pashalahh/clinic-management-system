import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TagihanService } from './tagihan.service.js';
import { TagihanController } from './tagihan.controller.js';
import { Tagihan } from './entities/tagihan.entity.js';
import { TagihanDetail } from './entities/tagihan-detail.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Tagihan, TagihanDetail])],
  controllers: [TagihanController],
  providers: [TagihanService],
})
export class TagihanModule {}
