import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';

// Satu baris obat yang diresepkan (padanan OrderItemDto di materi dosen)
export class ItemResepDto {
    @IsNotEmpty({ message: 'Obat harus diisi' })
    @IsUUID('4', { message: 'obatId harus berupa UUID yang valid' })
    readonly obatId: string;

    @IsInt({ message: 'Jumlah harus berupa bilangan bulat' })
    @Min(1, { message: 'Jumlah obat minimal 1' })
    readonly jumlah: number;
}

export class CreateRekamMedisDto {
    // janji_temu (1) -> (0..1) rekam_medis
    @IsNotEmpty({ message: 'Janji temu harus diisi' })
    @IsUUID('4', { message: 'janjiTemuId harus berupa UUID yang valid' })
    readonly janjiTemuId: string;

    @IsNotEmpty({ message: 'Catatan kunjungan harus diisi' })
    @IsString({ message: 'Catatan kunjungan harus berupa teks' })
    readonly catatanKunjungan: string;

    @IsOptional()
    @IsString({ message: 'Tindakan harus berupa teks' })
    readonly tindakan?: string;

    // Opsional: daftar obat. Jika diisi, sistem otomatis memotong stok dan membuat tagihan.
    @IsOptional()
    @IsArray({ message: 'Resep harus berupa daftar obat' })
    @ArrayMaxSize(20, { message: 'Resep maksimal 20 jenis obat' })
    @ValidateNested({ each: true })
    @Type(() => ItemResepDto)
    readonly resep?: ItemResepDto[];
}
