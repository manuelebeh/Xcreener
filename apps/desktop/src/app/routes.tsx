import { Navigate, Route, Routes } from 'react-router-dom';
import { EditorView } from '@/modules/editor';
import { HistoryView } from '@/modules/history';
import { SettingsPanel } from '@/modules/settings';
import { TemplatesView } from '@/modules/templates';
import { EditorEmptyState } from './components/EditorEmptyState';

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <main className="flex min-h-0 w-full flex-1 flex-col">
            <EditorView emptyState={<EditorEmptyState />} />
          </main>
        }
      />
      <Route
        path="/settings/:page?"
        element={
          <main className="flex min-h-0 w-full flex-1">
            <SettingsPanel />
          </main>
        }
      />
      <Route
        path="/history"
        element={
          <main className="flex min-h-0 w-full flex-1">
            <HistoryView />
          </main>
        }
      />
      <Route
        path="/templates"
        element={
          <main className="box-border min-h-0 w-full flex-1 overflow-y-auto px-6 py-5">
            <TemplatesView />
          </main>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
