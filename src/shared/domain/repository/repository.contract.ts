export interface Repository<Entity> {
  create(entity: Entity): Promise<Entity>;
  update(entity: Entity): Promise<void>;
  delete(entity: Entity): Promise<void>;
}
