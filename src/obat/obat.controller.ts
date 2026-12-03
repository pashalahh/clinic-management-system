import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ObatService } from './obat.service.js';
import { CreateObatDto } from './dto/create-obat.dto.js';
import { UpdateObatDto } from './dto/update-obat.dto.js';

@Controller('obat')
export class ObatController {
  constructor(private readonly obatService: ObatService) {}

  @Post()
  create(@Body() dto: CreateObatDto) {
    return this.obatService.create(dto);
  }

  @Get()
  findAll() {
    return this.obatService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.obatService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateObatDto) {
    return this.obatService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.obatService.remove(id);
  }
}
