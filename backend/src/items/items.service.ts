import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Item } from './entities/item.entity';
import { GetItemsQueryDto } from './dto/get-items-query.dto';

@Injectable()
export class ItemsService {
  constructor(
    @InjectRepository(Item)
    private itemsRepository: Repository<Item>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async findAll(query: GetItemsQueryDto): Promise<Item[]> {
    const { limit = 10, offset = 0 } = query;
    
    // Create cache key based on query parameters
    const cacheKey = `items:${limit}:${offset}`;
    
    // Try to get from cache
    const cached = await this.cacheManager.get<Item[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Query database
    const items = await this.itemsRepository.find({
      take: limit,
      skip: offset,
      order: {
        createdAt: 'DESC',
      },
    });

    // Store in cache
    await this.cacheManager.set(cacheKey, items);

    return items;
  }
}

