import { Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { TagihanService } from './tagihan.service.js';

// Tagihan dibuat otomatis oleh transaksi P
@Controller('tagihan')
export class TagihanController {
  constructor(private readonly tagihanService: TagihanService) {}

  @Get()
  findAll() {
    return this.tagihanService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tagihanService.findOne(id);
  }

  // PATCH /tagihan/:id/bayar
  @Patch(':id/bayar')
  bayar(@Param('id', ParseUUIDPipe) id: string) {
    return this.tagihanService.bayar(id);
  }
}
