import { Check, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from "typeorm";
import { Tagihan } from "./tagihan.entity.js";
import { Obat } from "../../obat/entities/obat.entity.js";
import { desimalTransformer } from "../../common/transformers/desimal.transformer.js";

// Satu obat hanya boleh muncul satu kali per tagihan.
@Entity({ name: 'tagihan_detail' })
@Index('UQ_tagihan_detail_tagihan_obat', ['tagihanId', 'obatId'], { unique: true })
@Check('CHK_tagihan_detail_jumlah_minimal_satu', '"jumlah" >= 1')
export class TagihanDetail {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    // tagihan (1) -> (N) tagihan_detail
    @ManyToOne(() => Tagihan, (tagihan) => tagihan.detail, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'tagihan_id' })
    tagihan: Relation<Tagihan>;

    @Column({ name: 'tagihan_id', type: 'uuid' })
    tagihanId: string;

    // obat (1) -> (N) tagihan_detail
    @ManyToOne(() => Obat, { nullable: false, onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'obat_id' })
    obat: Relation<Obat>;

    @Column({ name: 'obat_id', type: 'uuid' })
    obatId: string;

    @Column({ type: 'int' })
    jumlah: number;

    // Harga saat transaksi (snapshot) -> jika harga obat berubah nanti, tagihan lama tidak ikut berubah
    @Column({ type: 'decimal', precision: 12, scale: 2, transformer: desimalTransformer })
    harga: number;

    @Column({ type: 'decimal', precision: 12, scale: 2, transformer: desimalTransformer })
    subtotal: number;
}
