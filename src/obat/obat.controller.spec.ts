import { Test, TestingModule } from '@nestjs/testing';
import { ObatController } from './obat.controller.js';
import { ObatService } from './obat.service.js';

describe('ObatController', () => {
  let controller: ObatController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ObatController],
      providers: [ObatService],
    }).compile();

    controller = module.get<ObatController>(ObatController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
