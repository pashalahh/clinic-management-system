// Kode error PostgreSQL untuk pelanggaran UNIQUE (duplikat data)
const KODE_PELANGGARAN_UNIK = '23505';

export interface PelanggaranUnik {
    // Nama constraint / index yang dilanggar (jika diberikan oleh database)
    constraint?: string;
}

// Mengecek apakah sebuah error berasal dari pelanggaran UNIQUE di PostgreSQL.
// Mengembalikan null jika bukan.
// Ini penting untuk Isolation: jika dua request balapan, database yang menjadi
// "wasit terakhir" dan salah satunya ditolak dengan error 23505.
export function bacaPelanggaranUnik(error: unknown): PelanggaranUnik | null {
    const e = error as {
        code?: string;
        constraint?: string;
        driverError?: { code?: string; constraint?: string };
    };
    const kode = e?.driverError?.code ?? e?.code;
    if (kode !== KODE_PELANGGARAN_UNIK) {
        return null;
    }
    return { constraint: e?.driverError?.constraint ?? e?.constraint };
}

// Pembulatan uang 2 desimal 
export function bulatkanUang(nilai: number): number {
    return Math.round((nilai + Number.EPSILON) * 100) / 100;
}
