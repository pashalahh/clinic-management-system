import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { desimalTransformer } from "../../common/transformers/desimal.transformer.js";

// CHECK constraint = pagar terakhir di level database (Consistency):
// walaupun ada bug di kode, database tetap menolak stok / harga negatif.
@Entity({ name: 'obat' })
@Check('CHK_obat_stok_tidak_negatif', '"stok" >= 0')
@Check('CHK_obat_harga_tidak_negatif', '"harga" >= 0')
export class Obat {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'nama_obat', type: 'varchar', length: 150, unique: true })
    namaObat: string;

    // Contoh: tablet, kapsul, botol, strip
    @Column({ type: 'varchar', length: 30 })
    satuan: string;

    @Column({ type: 'decimal', precision: 12, scale: 2, transformer: desimalTransformer })
    harga: number;

    @Column({ type: 'int', default: 0 })
    stok: number;

    @Column({ name: 'status_aktif', type: 'boolean', default: true })
    statusAktif: boolean;

    @CreateDateColumn({ name: 'dibuat_pada' })
    dibuatPada: Date;

    @UpdateDateColumn({ name: 'diperbarui_pada' })
    diperbaruiPada: Date;
}
