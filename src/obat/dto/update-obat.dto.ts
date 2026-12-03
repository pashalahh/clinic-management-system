import { PartialType } from '@nestjs/mapped-types';
import { CreateObatDto } from './create-obat.dto.js';

export class UpdateObatDto extends PartialType(CreateObatDto) {}
