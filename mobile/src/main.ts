import { App } from '@capacitor/app';
import { FirebaseMessaging } from '@capacitor-firebase/messaging';
import { bootstrapApplication } from '@angular/platform-browser';
import { Location } from '@angular/common';
import { NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { AppComponent } from '../web/src/app/app.component';
import { appConfig } from '../web/src/app/app.config';
import { parseConnect, parseReferrer, rememberConnect } from '../web/src/app/core/connect';
import { setNative } from '../web/src/app/core/native';
import { Pharma, createNativeApp } from './native-app';

/** The page inside the app for a link such as https://pharmaconnect.appslin.com/d/ABCD2345?p=G012. */
function pathOf(url: string): string | null {
  try {
    const u = new URL(url);
    const l = parseConnect(url);
    if (l) return `/d/${l.code}${l.party ? `?p=${encodeURIComponent(l.party)}` : ''}`;
    return u.pathname.startsWith('/join/') ? u.pathname : null;
  } catch { return null; }
}

async function start(): Promise<void> {
  setNative(await createNativeApp());

  // Where to open: the link that was tapped, or the bill QR that led to the install.
  let first = pathOf((await App.getLaunchUrl())?.url ?? '');
  try {
    const l = parseReferrer((await Pharma.installReferrer()).referrer);
    if (l) { rememberConnect(l); first ??= `/d/${l.code}${l.party ? `?p=${encodeURIComponent(l.party)}` : ''}`; }
  } catch { /* not installed from the Play Store */ }
  if (first) history.replaceState(null, '', first);

  const app = await bootstrapApplication(AppComponent, appConfig);
  const router = app.injector.get(Router);
  const location = app.injector.get(Location);
  const zone = app.injector.get(NgZone);
  const go = (path: string) => zone.run(() => void router.navigateByUrl(path));

  await App.addListener('appUrlOpen', e => { const p = pathOf(e.url); if (p) go(p); });
  await App.addListener('backButton', ({ canGoBack }) => zone.run(() => {
    const dialog = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop();
    if (dialog) { dialog.close(); return; }
    const scrim = document.querySelector<HTMLElement>('.drawer-open .scrim');
    if (scrim) { scrim.click(); return; }
    if (canGoBack && !['/', '/login'].includes(router.url.split('?')[0])) location.back();
    else void App.minimizeApp();
  }));
  await FirebaseMessaging.addListener('notificationActionPerformed', e => {
    const chatId = (e.notification.data as { chatId?: string } | undefined)?.chatId;
    if (chatId && /^[0-9a-f-]{36}$/i.test(chatId)) go(`/chats/${chatId}`);
  });
}

start().catch(err => console.error(err));
