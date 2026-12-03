import { Check, Column, CreateDateColumn, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from "typeorm";
import { RekamMedis } from "../../rekam-medis/entities/rekam-medis.entity.js";
import { TagihanDetail } from "./tagihan-detail.entity.js";
import { StatusTagihan } from "../enums/status-tagihan.enum.js";
import { desimalTransformer } from "../../common/transformers/desimal.transformer.js";

@Entity({ name: 'tagihan' })
@Check('CHK_tagihan_total_tidak_negatif', '"total" >= 0')
export class Tagihan {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    // Dibuat otomatis oleh sistem
    @Column({ name: 'nomor_tagihan', type: 'varchar', length: 30, unique: true })
    nomorTagihan: string;

    // rekam_medis (1) -> (0..1) tagihan
    @OneToOne(() => RekamMedis, (rekamMedis) => rekamMedis.tagihan, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'rekam_medis_id' })
    rekamMedis: Relation<RekamMedis>;

    @Column({ name: 'rekam_medis_id', type: 'uuid' })
    rekamMedisId: string;

    @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: desimalTransformer })
    total: number;

    @Column({
        type: 'enum',
        enum: StatusTagihan,
        enumName: 'status_tagihan_enum',
        default: StatusTagihan.BELUM_BAYAR,
    })
    status: StatusTagihan;

    // tagihan (1) -> (N) tagihan_detail
    @OneToMany(() => TagihanDetail, (detail) => detail.tagihan)
    detail: TagihanDetail[];

    @CreateDateColumn({ name: 'dibuat_pada' })
    dibuatPada: Date;

    @UpdateDateColumn({ name: 'diperbarui_pada' })
    diperbaruiPada: Date;
}
