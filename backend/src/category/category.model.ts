import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({ tableName: 'categories', timestamps: false, underscored: true })
export class Category extends Model {
  declare id: number;
  @Column(DataType.INTEGER) declare userId: number;
  @Column(DataType.STRING(60)) declare name: string;
  @Column(DataType.DATE) declare archivedAt: Date | null;
}
