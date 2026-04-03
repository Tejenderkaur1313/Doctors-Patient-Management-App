import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout({ title, subtitle, children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title={title} subtitle={subtitle} />
        <main className="page-body">
          {children}
        </main>
      </div>
    </div>
  );
}
