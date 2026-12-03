import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateObatDto {
    @IsNotEmpty({ message: 'Nama obat harus diisi' })
    @IsString({ message: 'Nama obat harus berupa teks' })
    @MaxLength(150, { message: 'Nama obat maksimal 150 karakter' })
    readonly namaObat: string;

    @IsNotEmpty({ message: 'Satuan harus diisi' })
    @IsString({ message: 'Satuan harus berupa teks' })
    @MaxLength(30, { message: 'Satuan maksimal 30 karakter' })
    readonly satuan: string;

    @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Harga harus berupa angka (maksimal 2 desimal)' })
    @Min(0, { message: 'Harga tidak boleh negatif' })
    readonly harga: number;

    @IsInt({ message: 'Stok harus berupa bilangan bulat' })
    @Min(0, { message: 'Stok tidak boleh negatif' })
    readonly stok: number;

    @IsOptional()
    @IsBoolean({ message: 'statusAktif harus true atau false' })
    readonly statusAktif?: boolean;
}
