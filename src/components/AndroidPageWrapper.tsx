import { useNavigate } from 'react-router-dom';
import { MobileLayout } from '../components/layouts/MobileLayout';

interface AndroidPageWrapperProps {
  children: React.ReactNode;
  title: string;
  permission?: string;
}

export function AndroidPageWrapper({ children, title }: AndroidPageWrapperProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate('/android');
  };

  return (
    <MobileLayout 
      title={title} 
      showBack={true} 
      onBack={handleBack}
    >
      {children}
    </MobileLayout>
  );
}