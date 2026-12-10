import { catalogDriver } from '../catalog-driver';
import { MouseDriver } from '../driver';
import { LOGITECH_MODELS } from './catalog';
import { LogitechConnection } from './connection';
import { HIDPP_LONG_REPORT } from './hidpp';

const VENDOR_DEFINED_MIN = 0xff00;

/** A interface HID++ é a vendor-defined que aceita o report longo (0x11). */
function configInterface(interfaces: readonly HIDDevice[]): HIDDevice {
  const vendor = interfaces.filter((d) =>
    d.collections.some((c) => (c.usagePage ?? 0) >= VENDOR_DEFINED_MIN),
  );
  const preferred = vendor.find((d) =>
    d.collections.some((c) =>
      (c.outputReports ?? []).some((r) => r.reportId === HIDPP_LONG_REPORT),
    ),
  );
  const chosen = preferred ?? vendor[0];
  if (!chosen) throw new Error('interface de configuração não encontrada');
  return chosen;
}

export const logitechDriver: MouseDriver = {
  ...catalogDriver('logitech', 'Logitech', LOGITECH_MODELS),
  async connect(interfaces, model) {
    const device = configInterface(interfaces);
    if (!device.opened) await device.open();
    return new LogitechConnection(device, model);
  },
};
