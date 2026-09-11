import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './modules/user/user.model';
import AccessLevel from './modules/auth/auth.model';
import logger from './core/logger/logger';

dotenv.config({ quiet: true });

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    logger.info('Connected to MongoDB');

    let adminLevel = await AccessLevel.findOne({ name: 'Administrador' });
    if (!adminLevel) {
      adminLevel = await AccessLevel.create({
        name: 'Administrador',
        permissions: ['*']
      });
      logger.info('Admin AccessLevel created');
    }

    const existingAdmin = await User.findOne({ email: 'admin@tr069.com.br' });
    if (!existingAdmin) {
      await User.create({
        name: 'Administrador Sistema',
        email: 'admin@tr069.com.br',
        password: 'admin_password_2026', // Será hasheado pelo pre-save hook
        accessLevelId: adminLevel._id,
        isActive: true
      });
      logger.info('Admin User created: admin@tr069.com.br / admin_password_2026');
    } else {
      logger.info('Admin User already exists');
    }

    const existingAlec = await User.findOne({ email: 'alec@acesso.net' });
    if (!existingAlec) {
      await User.create({
        name: 'Alec',
        email: 'alec@acesso.net',
        password: 'Mudar123', // Será hasheado pelo pre-save hook
        accessLevelId: adminLevel._id,
        isActive: true
      });
      logger.info('User created: alec@acesso.net / Mudar123');
    } else {
      logger.info('User alec@acesso.net already exists');
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error(`Seed error: ${error}`);
    process.exit(1);
  }
};

seed();
