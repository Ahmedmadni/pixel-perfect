import { createFileRoute, Link } from "@tanstack/react-router";
import { Car, Gauge, Plus, Receipt, Stethoscope, Wrench, type LucideIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState, NotConnectedState, QueryErrorState } from "@/components/common/states";
import { primaryBtn } from "@/components/common/buttons";
import { Skeleton } from "@/components/ui/skeleton";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";
import { UpcomingMaintenanceCard } from "@/features/maintenance/components/UpcomingMaintenanceCard";
import { MonthlyExpenseCard } from "@/features/expenses/components/MonthlyExpenseCard";
import { DiagnosticAlertCard } from "@/features/diagnostics/components/DiagnosticAlertCard";
import { ReminderDashboardCard } from "@/features/reminders/components/ReminderDashboardCard";
import { SymptomDueCard } from "@/features/symptoms/components/SymptomDueCard";
import { isNotConnected } from "@/lib/data-provider";
import { formatCurrency, formatKm } from "@/lib/format";
import { currentBookValue } from "@/features/depreciation/lib/depreciation";
import { vehicleTitle } from "@/types/vehicle";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "لوحة المتابعة · كمتر" },
      { name: "description", content: "متابعة حالة سيارتك وعدادها وصيانتها من مكان واحد." },
      { property: "og:title", content: "لوحة المتابعة · كمتر" },
      { property: "og:description", content: "متابعة حالة سيارتك وعدادها وصيانتها من مكان واحد." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "كمتر" },
      { property: "og:locale", content: "ar_AR" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://frame-capture-sparkle.lovable.app/" },
    ],
    links: [
      { rel: "canonical", href: "https://frame-capture-sparkle.lovable.app/" },
    ],
  }),
  component: Dashboard,
});

function QuickAction({
  icon: Icon,
  label,
  to,
  soon,
}: {
  icon: LucideIcon;
  label: string;
  to: "/vehicles/new" | "/vehicles" | "/maintenance" | "/expenses" | "/symptoms";
  soon?: boolean;
}) {
  return (
    <Link to={to} className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-4 ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md">
      <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand-deep"><Icon className="size-5" /></span>
      <span className="text-sm font-medium">{label}</span>
      {soon ? <span className="text-[10px] text-ink-soft">قريباً</span> : null}
    </Link>
  );
}

function Dashboard() {
  const q = useVehicles();
  const primary = q.data?.find((vehicle) => vehicle.is_active) ?? q.data?.[0];

  return (
    <AppShell title="مرحبًا بك" subtitle="متابعة حالة سيارتك">
      {q.isPending ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : q.isError ? (
        isNotConnected(q.error) ? (
          <NotConnectedState title="قاعدة البيانات غير متصلة بعد" description="ستظهر هنا سيارتك وقراءة العداد الحالية فور تفعيل الاتصال." />
        ) : (
          <QueryErrorState error={q.error} onRetry={() => q.refetch()} />
        )
      ) : !primary ? (
        <EmptyState
          icon={Car}
          title="لا توجد سيارات مسجلة حتى الآن"
          description="ابدأ بإضافة سيارتك الأولى"
          action={<Link to="/vehicles/new" className={primaryBtn}><Plus className="size-4" /> إضافة سيارة</Link>}
        />
      ) : (
        <Link to="/vehicles/$vehicleId" params={{ vehicleId: primary.id }} className="block rounded-2xl bg-brand-deep p-6 text-primary-foreground shadow-lg sm:p-8">
          <p className="text-sm opacity-80" dir="auto">{vehicleTitle(primary)}</p>
          <p className="mt-4 flex items-center gap-2 text-sm opacity-80"><Gauge className="size-4" /> العداد الحالي</p>
          <p className="num mt-1 text-4xl font-semibold sm:text-5xl">{formatKm(primary.current_odometer)}</p>
          <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="opacity-80">قيمة الشراء</p>
              <p className="num mt-1 font-semibold">{primary.purchase_price != null ? formatCurrency(primary.purchase_price) : "غير مسجلة"}</p>
            </div>
            <div>
              <p className="opacity-80">القيمة الدفترية الحالية</p>
              <p className="num mt-1 font-semibold">
                {(() => {
                  const value = currentBookValue(primary.purchase_price, primary.purchase_date);
                  return value != null ? formatCurrency(value) : "—";
                })()}
              </p>
            </div>
          </div>
        </Link>
      )}

      <h2 className="mt-8 mb-3 text-base font-semibold">إجراءات سريعة</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <QuickAction icon={Plus} label="إضافة سيارة" to="/vehicles/new" />
        <QuickAction icon={Gauge} label="تحديث العداد" to="/vehicles" />
        <QuickAction icon={Wrench} label="تسجيل صيانة" to="/maintenance" />
        <QuickAction icon={Receipt} label="المصروفات" to="/expenses" />
        <QuickAction icon={Stethoscope} label="الأعراض وسجل السيارة" to="/symptoms" />
      </div>

      {primary ? <div className="mt-8"><UpcomingMaintenanceCard vehicle={primary} /></div> : null}
      {primary ? <SymptomDueCard vehicle={primary} /> : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <MonthlyExpenseCard />
        {primary ? <DiagnosticAlertCard vehicle={primary} /> : null}
        {primary ? <ReminderDashboardCard vehicle={primary} /> : null}
      </div>
    </AppShell>
  );
}
