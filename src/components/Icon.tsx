// Material Symbols, Outlined, weight 400 (plan §8): only the icons the site uses are imported,
// and each is drawn inline so it takes the text colour.
import android from "@material-symbols/svg-400/outlined/android.svg?raw";
import accountBalanceWallet from "@material-symbols/svg-400/outlined/account_balance_wallet.svg?raw";
import checkCircle from "@material-symbols/svg-400/outlined/check_circle.svg?raw";
import chevronRight from "@material-symbols/svg-400/outlined/chevron_right.svg?raw";
import computer from "@material-symbols/svg-400/outlined/computer.svg?raw";
import desktopWindows from "@material-symbols/svg-400/outlined/desktop_windows.svg?raw";
import darkMode from "@material-symbols/svg-400/outlined/dark_mode.svg?raw";
import download from "@material-symbols/svg-400/outlined/download.svg?raw";
import group from "@material-symbols/svg-400/outlined/group.svg?raw";
import info from "@material-symbols/svg-400/outlined/info.svg?raw";
import language from "@material-symbols/svg-400/outlined/language.svg?raw";
import lightMode from "@material-symbols/svg-400/outlined/light_mode.svg?raw";
import expand from "@material-symbols/svg-400/outlined/keyboard_arrow_down.svg?raw";
import lock from "@material-symbols/svg-400/outlined/lock.svg?raw";
import menu from "@material-symbols/svg-400/outlined/menu.svg?raw";
import mobile from "@material-symbols/svg-400/outlined/mobile.svg?raw";
import receiptLong from "@material-symbols/svg-400/outlined/receipt_long.svg?raw";
import backup from "@material-symbols/svg-400/outlined/settings_backup_restore.svg?raw";
import spa from "@material-symbols/svg-400/outlined/spa.svg?raw";
import sync from "@material-symbols/svg-400/outlined/sync.svg?raw";
import update from "@material-symbols/svg-400/outlined/update.svg?raw";
import verifiedUser from "@material-symbols/svg-400/outlined/verified_user.svg?raw";
import wifiOff from "@material-symbols/svg-400/outlined/wifi_off.svg?raw";
import styles from "./Icon.module.css";

const path = (svg: string) => /\sd="([^"]+)"/.exec(svg)?.[1] ?? "";

const PATHS = {
  wallet: path(accountBalanceWallet),
  check: path(checkCircle),
  chevron: path(chevronRight),
  system: path(computer),
  light: path(lightMode),
  dark: path(darkMode),
  download: path(download),
  group: path(group),
  info: path(info),
  expand: path(expand),
  lock: path(lock),
  menu: path(menu),
  mobile: path(mobile),
  receipt: path(receiptLong),
  spa: path(spa),
  sync: path(sync),
  offline: path(wifiOff),
  android: path(android),
  windows: path(desktopWindows),
  backup: path(backup),
  web: path(language),
  update: path(update),
  verified: path(verifiedUser),
};

export type IconName = keyof typeof PATHS;

/** Decorative by default: hidden from screen readers, so the text beside it carries the meaning. */
export function Icon({ name, small = false }: { name: IconName; small?: boolean }) {
  return (
    <svg
      className={small ? `${styles.icon} ${styles.small}` : styles.icon}
      viewBox="0 -960 960 960"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
