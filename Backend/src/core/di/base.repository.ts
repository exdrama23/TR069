import { Model, Document } from "mongoose";

export interface PaginatedResult<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

type QueryFilter = Record<string, unknown>;
type UpdateData = Record<string, unknown>;

export abstract class BaseRepository<T extends Document> {
    protected readonly model: Model<T>;

    constructor(model: Model<T>) {
        this.model = model;
    }

    async findById(id: string): Promise<T | null> {
        return this.model.findById(id).exec();
    }

    async findOne(filter: QueryFilter): Promise<T | null> {
        return this.model.findOne(filter).exec();
    }

    async find(filter: QueryFilter = {}): Promise<T[]> {
        return this.model.find(filter).exec();
    }

    async create(data: Partial<T>): Promise<T> {
        return this.model.create(data);
    }

    async updateById(id: string, update: UpdateData): Promise<T | null> {
        return this.model.findByIdAndUpdate(id, update, { new: true }).exec();
    }

    async updateOne(filter: QueryFilter, update: UpdateData): Promise<T | null> {
        return this.model.findOneAndUpdate(filter, update, { new: true }).exec();
    }

    async deleteById(id: string): Promise<T | null> {
        return this.model.findByIdAndDelete(id).exec();
    }

    async deleteOne(filter: QueryFilter): Promise<T | null> {
        return this.model.findOneAndDelete(filter).exec();
    }

    async count(filter: QueryFilter = {}): Promise<number> {
        return this.model.countDocuments(filter).exec();
    }

    async exists(filter: QueryFilter): Promise<boolean> {
        return (await this.model.exists(filter)) !== null;
    }

    async paginate(
        filter: QueryFilter = {},
        options: {
            page?: number;
            limit?: number;
            sort?: Record<string, 1 | -1>;
        } = {},
    ): Promise<PaginatedResult<T>> {
        const page = Math.max(1, options.page ?? 1);
        const limit = Math.max(1, options.limit ?? 20);
        const sort = options.sort ?? {};

        const [data, total] = await Promise.all([
            this.model
                .find(filter)
                .sort(sort)
                .skip((page - 1) * limit)
                .limit(limit)
                .exec(),
            this.model.countDocuments(filter).exec(),
        ]);

        return {
            data,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }
}
