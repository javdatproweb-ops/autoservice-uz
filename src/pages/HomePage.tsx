import { useState } from 'react';
import { Header } from '../components/Header';
import { HeroDiagnosticSection } from '../components/HeroDiagnosticSection';
import { ServicesSection } from '../components/ServicesSection';
import { MastersAndReviewsSection } from '../components/MastersAndReviewsSection';
import { WorkflowAndFeedbackSection } from '../components/WorkflowAndFeedbackSection';
import { Footer } from '../components/Footer';
import { AiAssistantWidget } from '../components/AiAssistantWidget';

export function HomePage() {
  const [bookingCar, setBookingCar] = useState<string>(
    'Chevrolet Cobalt 1.5 AT',
  );
  const [bookingService, setBookingService] = useState<string>(
    'Плановое ТО: замена моторного масла и 3 фильтров',
  );

  function handlePresetSelect(carModel: string, serviceSummary: string) {
    setBookingCar(carModel);
    setBookingService(serviceSummary);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f2f4f7]">
      <Header />
      <main className="flex-1">
        <HeroDiagnosticSection onSelectPresetForBooking={handlePresetSelect} />
        <ServicesSection onPickServiceForBooking={setBookingService} />
        <MastersAndReviewsSection />
        <WorkflowAndFeedbackSection
          prefillCarModel={bookingCar}
          prefillService={bookingService}
        />
      </main>
      <Footer />
      <AiAssistantWidget />
    </div>
  );
}
