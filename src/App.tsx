import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from '@/store';
import { AppLayout } from '@/components/layout/AppLayout';
import { Dashboard } from '@/pages/Dashboard';
import { NewProject } from '@/pages/NewProject';
import { ProjectDetail } from '@/pages/ProjectDetail';

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/new" element={<NewProject />} />
            <Route path="/project/:id" element={<ProjectDetail />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </StoreProvider>
  );
}
