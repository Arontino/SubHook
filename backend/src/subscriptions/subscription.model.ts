import {
  BelongsTo,
  Column,
  DataType,
  Model,
  Table,
} from 'sequelize-typescript';
import { Category } from '../category/category.model.js';
import { Currency } from '../common/enums/currency.enum.js';
import { Period } from '../common/enums/billing-period.enum.js';
import { Status } from '../common/enums/subscription-status.enum.js';
import { Service } from '../service/service.model.js';

@Table({ tableName: 'subscriptions', timestamps: false, underscored: true })
export class Subscription extends Model {
  declare id: number;
  @Column(DataType.INTEGER) declare userId: number;
  @Column(DataType.INTEGER) declare serviceId: number;
  @Column(DataType.DECIMAL(16, 3)) declare amount: string;
  @Column(DataType.STRING(3)) declare currency: Currency;
  @Column(DataType.STRING) declare billingPeriod: Period;
  @Column(DataType.DATEONLY) declare firstChargeOn: string;
  @Column(DataType.STRING) declare status: Status;

  @BelongsTo(() => Service, { foreignKey: 'serviceId', constraints: false })
  declare service?: Service;
}

export const includeService = { model: Service, include: [Category] };
