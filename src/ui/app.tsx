import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

import { TasksPage } from './routes/tasks/tasks-page';

const EditPage = lazy(async () => {
  const { EditPage: component } = await import('./routes/edit/edit-page');
  return { default: component };
});

/** The SPA: the checklist at `/`, its editor at `/edit`. */
export function App() {
  return (
    <BrowserRouter>
      <Suspense>
        <Routes>
          <Route index element={<TasksPage />} />
          <Route path="edit" element={<EditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
