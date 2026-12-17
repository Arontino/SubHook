import {
  BelongsTo,
  Column,
  DataType,
  DefaultScope,
  Model,
  Table,
} from 'sequelize-typescript';
import { Category } from '../category/category.model.js';

@DefaultScope(() => ({ attributes: { exclude: ['logoFile'] } }))
@Table({ tableName: 'services', timestamps: false, underscored: true })
export class Service extends Model {
  declare id: number;
  @Column(DataType.INTEGER) declare userId: number;
  @Column(DataType.INTEGER) declare categoryId: number;
  @Column(DataType.STRING(100)) declare name: string;
  @Column(DataType.DATE) declare archivedAt: Date | null;
  @Column(DataType.STRING(2048)) declare website: string | null;
  @Column(DataType.STRING(20)) declare logoMime: string | null;
  @Column(DataType.STRING(69)) declare logoFile: string | null;

  @BelongsTo(() => Category, { foreignKey: 'categoryId', constraints: false })
  declare category?: Category;
}
