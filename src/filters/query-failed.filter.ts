import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

interface ResponseMinimal {
    status(kode: number): { json(isi: unknown): void };
}

interface PemetaanError {
    statusCode: HttpStatus;
    pesan: string;
}

// Kode error PostgreSQL -> status code HTTP yang tepat.
const PETA_ERROR_POSTGRES: Record<string, PemetaanError> = {
    '23505': { statusCode: HttpStatus.CONFLICT, pesan: 'Data duplikat: data yang sama sudah ada' },
    '23503': { statusCode: HttpStatus.CONFLICT, pesan: 'Data berelasi dengan data lain atau data yang dirujuk tidak ditemukan' },
    '23502': { statusCode: HttpStatus.BAD_REQUEST, pesan: 'Ada kolom wajib yang kosong' },
    '23514': { statusCode: HttpStatus.BAD_REQUEST, pesan: 'Data melanggar aturan database (contoh: stok atau harga negatif)' },
    '22P02': { statusCode: HttpStatus.BAD_REQUEST, pesan: 'Format data tidak valid' },
    '22001': { statusCode: HttpStatus.BAD_REQUEST, pesan: 'Data terlalu panjang' },
};

@Catch(QueryFailedError)
export class QueryFailedFilter implements ExceptionFilter {
    private readonly logger = new Logger(QueryFailedFilter.name);

    catch(exception: QueryFailedError, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<ResponseMinimal>();
        const driverError = (exception as { driverError?: { code?: string } }).driverError;
        const kode = driverError?.code ?? (exception as { code?: string }).code ?? '';

        const peta = PETA_ERROR_POSTGRES[kode];
        if (peta) {
            response.status(peta.statusCode).json({
                statusCode: peta.statusCode,
                message: peta.pesan,
                error: HttpStatus[peta.statusCode],
            });
            return;
        }

        // Error database lain = masalah server. Detail SQL hanya masuk log, TIDAK dikirim ke klien.
        this.logger.error(`Query gagal (kode ${kode || 'tidak diketahui'}): ${exception.message}`);
        response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            message: 'Terjadi kesalahan pada server',
            error: 'Internal Server Error',
        });
    }
}
