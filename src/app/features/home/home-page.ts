import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HidService } from '../../core/hid/hid.service';
import { MouseSession } from '../../core/mouse/mouse-session';
import { AppHeader } from '../../shared/app-header';
import { DeviceImage } from '../../shared/device-image';
import { CONNECTION_ICON, CONNECTION_LABEL } from '../../shared/connection';
import { Icon } from '../../shared/icon';
import { MouseSilhouette } from '../../shared/mouse-silhouette';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, AppHeader, DeviceImage, Icon, MouseSilhouette],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly router = inject(Router);
  protected readonly hid = inject(HidService);
  protected readonly session = inject(MouseSession);

  protected readonly connectionIcon = CONNECTION_ICON;
  protected readonly connectionLabel = CONNECTION_LABEL;

  protected async connect(): Promise<void> {
    const id = await this.hid.request();
    if (id) void this.router.navigate(['/mouse', id]);
  }

  protected battery(id: string): string | undefined {
    const battery = this.session.stateOf(id)?.snapshot?.settings.battery;
    return battery?.kind === 'info' ? battery.value : undefined;
  }
}
