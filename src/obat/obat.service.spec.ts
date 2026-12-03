import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ObatService } from './obat.service.js';
import { Obat } from './entities/obat.entity.js';
import { TagihanDetail } from '../tagihan/entities/tagihan-detail.entity.js';

describe('ObatService', () => {
  let service: ObatService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ObatService],
    }).compile();

    service = module.get<ObatService>(ObatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
