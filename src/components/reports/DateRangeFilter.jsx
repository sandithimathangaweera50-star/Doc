// Date Range Filter Component
import React from 'react';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/Button';
import { Calendar } from 'lucide-react';

const DateRangeFilter = ({ dateRange, onChange }) => {
  const handleStartDateChange = (e) => {
    onChange({
      ...dateRange,
      startDate: e.target.value
    });
  };

  const handleEndDateChange = (e) => {
    onChange({
      ...dateRange,
      endDate: e.target.value
    });
  };

  const setQuickRange = (days) => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    onChange({
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });
  };

  return (
    <div className="flex items-center space-x-4">
      <div className="flex items-center space-x-2">
        <Label htmlFor="startDate" className="text-sm">From:</Label>
        <Input
          id="startDate"
          type="date"
          value={dateRange.startDate}
          onChange={handleStartDateChange}
          className="w-auto"
        />
      </div>
      
      <div className="flex items-center space-x-2">
        <Label htmlFor="endDate" className="text-sm">To:</Label>
        <Input
          id="endDate"
          type="date"
          value={dateRange.endDate}
          onChange={handleEndDateChange}
          className="w-auto"
        />
      </div>

      <div className="flex space-x-2">
        <Button variant="outline" size="sm" onClick={() => setQuickRange(7)}>
          Last 7 days
        </Button>
        <Button variant="outline" size="sm" onClick={() => setQuickRange(30)}>
          Last 30 days
        </Button>
        <Button variant="outline" size="sm" onClick={() => setQuickRange(90)}>
          Last 90 days
        </Button>
      </div>
    </div>
  );
};

export default DateRangeFilter;
