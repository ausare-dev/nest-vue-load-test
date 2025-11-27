import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { ItemsModule } from './items/items.module';
import { Item } from './items/entities/item.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_DATABASE || 'loadtest',
      entities: [Item],
      synchronize: process.env.NODE_ENV !== 'production',
      logging: false,
      extra: {
        max: 20, // Connection pool size
      },
    }),
    CacheModule.register({
      ttl: 60 * 1000, // 60 seconds in milliseconds
      max: 100, // Maximum number of items in cache
      isGlobal: true,
    }),
    ItemsModule,
  ],
})
export class AppModule {}

