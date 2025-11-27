import { AppDataSource } from '../data-source';
import { Item } from '../items/entities/item.entity';

async function seed() {
  try {
    await AppDataSource.initialize();
    console.log('Database connection initialized');

    const itemRepository = AppDataSource.getRepository(Item);

    // Check if items already exist
    const count = await itemRepository.count();
    if (count >= 50000) {
      console.log(`Database already has ${count} items. Skipping seed.`);
      await AppDataSource.destroy();
      return;
    }

    console.log(`Current items count: ${count}`);
    console.log('Starting seed...');

    const batchSize = 1000;
    const totalItems = 50000;
    const itemsToCreate = totalItems - count;

    for (let i = 0; i < itemsToCreate; i += batchSize) {
      const items = [];
      const currentBatch = Math.min(batchSize, itemsToCreate - i);

      for (let j = 0; j < currentBatch; j++) {
        const item = new Item();
        item.name = `Item ${count + i + j + 1}`;
        item.createdAt = new Date();
        items.push(item);
      }

      await itemRepository.save(items);
      console.log(`Created ${i + currentBatch} / ${itemsToCreate} items`);
    }

    const finalCount = await itemRepository.count();
    console.log(`Seed completed! Total items: ${finalCount}`);

    await AppDataSource.destroy();
  } catch (error) {
    console.error('Error during seed:', error);
    process.exit(1);
  }
}

seed();

