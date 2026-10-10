import "reflect-metadata";
import { container as tsyringeContainer } from "tsyringe";
import constructor from "tsyringe/dist/typings/types/constructor";

export const container = tsyringeContainer;

export function registerSingleton<T>(token: constructor<T>): void {
    container.registerSingleton(token);
}
