import { MouseDriver } from './driver';
import { MouseModel } from './model';

/**
 * Driver básico que reconhece mouses por uma lista de modelos (VID e PID).
 * Marcas que já sabemos configurar acrescentam o connect().
 */
export function catalogDriver(
  id: string,
  brand: string,
  models: readonly MouseModel[],
): MouseDriver {
  return {
    id,
    brand,
    filters: models.map((m) => ({ vendorId: m.vendorId, productId: m.productId })),
    identify: (device) =>
      models.find((m) => m.vendorId === device.vendorId && m.productId === device.productId) ??
      null,
  };
}
