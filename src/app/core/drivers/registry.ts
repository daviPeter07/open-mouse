import { attackSharkDriver } from './attack-shark';
import { MouseDriver } from './driver';
import { fantechDriver } from './fantech';
import { logitechDriver } from './logitech';
import { MouseModel } from './model';

/** Todas as marcas que o app conhece. Uma marca nova entra aqui. */
export const DRIVERS: readonly MouseDriver[] = [logitechDriver, attackSharkDriver, fantechDriver];

/** Filtros do seletor do navegador: a soma do que cada driver aceita. */
export const BROWSER_FILTERS: HIDDeviceFilter[] = DRIVERS.flatMap((d) => [...d.filters]);

export interface Identified {
  driver: MouseDriver;
  model: MouseModel;
}

export function identify(device: HIDDevice): Identified | null {
  for (const driver of DRIVERS) {
    const model = driver.identify(device);
    if (model) return { driver, model };
  }
  return null;
}
