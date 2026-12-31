import { getMenu, getSettings } from '@/lib/store/data';
import { HeaderClient } from './HeaderClient';

export async function Header() {
  const [settings, menu] = await Promise.all([getSettings(), getMenu()]);
  return (
    <HeaderClient menu={menu} logo={settings.logo?.url ?? null} freeAbove={settings.shipping?.freeAbove ?? 0} />
  );
}
