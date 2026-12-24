import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { Subscription as RxSub } from 'rxjs';
import { NotificationService, Subscription } from './services/notification.service';
import {
  Notification as AppNotif,
  NotificationStats,
  NotificationStatus
} from './models/notification.models';

@Component({
  selector:    'app-root',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrls:   ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {

  // ── Auth ──────────────────────────────────────────────────────────────────
  get userName()  { return this.svc.userName; }
  get userEmail() { return this.svc.userEmail; }

  // ── Navigation ────────────────────────────────────────────────────────────
  currentNav: 'dashboard' | 'notifications' | 'subscriptions' = 'dashboard';

  // ── État des services ─────────────────────────────────────────────────────
  isBackendUp:   boolean = false;
  isEurekaUp:    boolean = false;
  private pingInterval: ReturnType<typeof setInterval> | null = null;

  // ── Notifications ─────────────────────────────────────────────────────────
  notifList:    AppNotif[]               = [];
  unreadCount:  number                   = 0;
  stats:        NotificationStats | null = null;
  isLoading:    boolean                  = false;
  filterStatus: NotificationStatus | 'ALL' = 'ALL';
  toastMessage: string | null            = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private sub = new RxSub();

  // ── Subscriptions ─────────────────────────────────────────────────────────
  subscriptions: Subscription[] = [];
  newZone: string = '';
  isSubLoading: boolean = false;

  constructor(public svc: NotificationService) {}

  ngOnInit(): void {
    this.pingStatus();
    this.loadAll();
    this.pingInterval = setInterval(() => this.pingStatus(), 15000);
    this.sub.add(this.svc.unreadCount.subscribe((c: number) => { this.unreadCount = c; }));
  }

  ngOnDestroy(): void {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.sub.unsubscribe();
  }

  // ── Status ────────────────────────────────────────────────────────────────
  pingStatus(): void {
    this.svc.checkHealth().subscribe((r: { status: string }) => { this.isBackendUp = r?.status === 'UP'; });
    this.svc.checkEurekaHealth().subscribe((r: { status: string }) => { this.isEurekaUp = r?.status === 'UP'; });
    this.svc.refreshUnreadCount();
  }

  // ── Navigation ────────────────────────────────────────────────────────────
  switchNav(nav: 'dashboard' | 'notifications' | 'subscriptions'): void {
    this.currentNav = nav;
    if (nav === 'notifications')  this.loadNotifications();
    if (nav === 'subscriptions')  this.loadSubscriptions();
    if (nav === 'dashboard')      this.loadAll();
  }

  // ── Load data ─────────────────────────────────────────────────────────────
  loadAll(): void {
    this.loadNotifications();
    this.svc.getStats().subscribe((s: NotificationStats) => { this.stats = s; });
  }

  loadNotifications(): void {
    this.isLoading = true;
    const obs = this.filterStatus === 'ALL'
      ? this.svc.getAll()
      : this.svc.getByStatus(this.filterStatus);
    obs.subscribe({
      next:  (d: AppNotif[]) => { this.notifList = d; this.isLoading = false; },
      error: ()               => { this.isLoading = false; }
    });
  }

  loadSubscriptions(): void {
    this.isSubLoading = true;
    this.svc.getSubscriptions().subscribe({
      next:  (d: Subscription[]) => { this.subscriptions = d; this.isSubLoading = false; },
      error: ()                   => { this.isSubLoading = false; }
    });
  }

  // ── Notifications actions ─────────────────────────────────────────────────
  markAsRead(n: AppNotif): void {
    if (n.status !== 'UNREAD') return;
    this.svc.markAsRead(n.id).subscribe({
      next:  (updated: AppNotif) => { n.status = updated.status; n.readAt = updated.readAt; this.showToast('Notification lue'); },
      error: ()                   => this.showToast('Erreur')
    });
  }

  markAllAsRead(): void {
    this.svc.markAllAsRead().subscribe({
      next:  () => { this.notifList.forEach((n: AppNotif) => { if (n.status === 'UNREAD') n.status = 'READ'; }); this.showToast('Toutes lues'); },
      error: () => this.showToast('Erreur')
    });
  }

  archiveNotif(n: AppNotif): void {
    this.svc.archive(n.id).subscribe({
      next:  () => { n.status = 'ARCHIVED'; this.showToast('Archivée'); },
      error: () => this.showToast('Erreur')
    });
  }

  deleteNotif(n: AppNotif): void {
    this.svc.delete(n.id).subscribe({
      next:  () => { this.notifList = this.notifList.filter((x: AppNotif) => x.id !== n.id); this.showToast('Supprimée'); },
      error: () => this.showToast('Erreur')
    });
  }

  applyFilter(): void { this.loadNotifications(); }

  // ── Subscriptions actions ─────────────────────────────────────────────────
  subscribeToZone(): void {
    const zone = this.newZone.trim();
    if (!zone) return;
    this.svc.subscribe(zone).subscribe({
      next:  (s: Subscription) => { this.subscriptions.push(s); this.newZone = ''; this.showToast('Abonné à ' + zone); },
      error: ()                 => this.showToast('Erreur d\'abonnement')
    });
  }

  unsubscribeZone(s: Subscription): void {
    this.svc.unsubscribe(s.id).subscribe({
      next:  () => { this.subscriptions = this.subscriptions.filter((x: Subscription) => x.id !== s.id); this.showToast('Désabonné de ' + s.zone); },
      error: () => this.showToast('Erreur')
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  get filteredNotifs(): AppNotif[] {
    return this.filterStatus === 'ALL'
      ? this.notifList
      : this.notifList.filter((n: AppNotif) => n.status === this.filterStatus);
  }

  showToast(msg: string): void {
    this.toastMessage = msg;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toastMessage = null; }, 3000);
  }

  logout(): void { this.svc.logout(); }

  getIcon(type: string): string { return this.svc.getTypeIcon(type); }
  getLabel(type: string): string { return this.svc.getTypeLabel(type); }
  getPriorityColor(p: string): string { return this.svc.getPriorityColor(p); }
  getTime(d?: string): string { return this.svc.getRelativeTime(d); }
}
