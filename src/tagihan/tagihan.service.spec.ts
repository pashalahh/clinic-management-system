import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { TagihanService } from './tagihan.service.js';
import { Tagihan } from './entities/tagihan.entity.js';
import { StatusTagihan } from './enums/status-tagihan.enum.js';

describe('TagihanService', () => {
  let service: TagihanService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TagihanService],
    }).compile();

    service = module.get<TagihanService>(TagihanService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
