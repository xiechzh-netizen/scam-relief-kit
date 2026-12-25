import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './AppShell';
import { PlaceholderPage } from './PlaceholderPage';
import { BreathingPage } from '../features/breathing/BreathingPage';
import { HomePage } from '../features/home/HomePage';
import { StopLossPage } from '../features/stop-loss/StopLossPage';
import { EvidencePage } from '../features/evidence/EvidencePage';
import { EvidenceDetailPage } from '../features/evidence/EvidenceDetailPage';
import { TimelinePage } from '../features/timeline/TimelinePage';
import { NextStepsPage } from '../features/next-steps/NextStepsPage';
import { ProgressPage } from '../features/progress/ProgressPage';
import { FamilyCardPage } from '../features/family/FamilyCardPage';

const ReportPage = lazy(() => import('../features/report/ReportPage').then((module) => ({
  default: module.ReportPage,
})));
const PrivacyPage = lazy(() => import('../features/privacy/PrivacyPage').then((module) => ({
  default: module.PrivacyPage,
})));
const PreventionPage = lazy(() => import('../features/prevention/PreventionPage').then((module) => ({
  default: module.PreventionPage,
})));
const SupportPage = lazy(() => import('../features/support/SupportPage').then((module) => ({
  default: module.SupportPage,
})));

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/breathing', element: <BreathingPage /> },
      { path: '/stop-loss', element: <StopLossPage /> },
      { path: '/evidence', element: <EvidencePage /> },
      { path: '/evidence/:id', element: <EvidenceDetailPage /> },
      { path: '/timeline', element: <TimelinePage /> },
      {
        path: '/report',
        element: (
          <Suspense fallback={<p role="status" className="muted">正在加载本地 PDF 导出模块…</p>}>
            <ReportPage />
          </Suspense>
        ),
      },
      { path: '/next-steps', element: <NextStepsPage /> },
      { path: '/progress', element: <ProgressPage /> },
      { path: '/family', element: <FamilyCardPage /> },
      {
        path: '/privacy',
        element: (
          <Suspense fallback={<p role="status" className="muted">正在加载本地隐私控制…</p>}>
            <PrivacyPage />
          </Suspense>
        ),
      },
      {
        path: '/prevention',
        element: (
          <Suspense fallback={<p role="status" className="muted">正在加载预防内容…</p>}>
            <PreventionPage />
          </Suspense>
        ),
      },
      {
        path: '/support',
        element: (
          <Suspense fallback={<p role="status" className="muted">正在加载支持信息…</p>}>
            <SupportPage />
          </Suspense>
        ),
      },
      { path: '*', element: <PlaceholderPage title="页面不存在" /> },
    ],
  },
], { basename: import.meta.env.BASE_URL });
