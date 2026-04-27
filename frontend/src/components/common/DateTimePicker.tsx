import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";

interface DateTimePickerProps {
  onConfirm: (date: string) => void;
  onCancel: () => void;
  initialValue?: string;
}

export default function DateTimePicker({ onConfirm, onCancel }: DateTimePickerProps) {
  const now = new Date();
  
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const [selectedHour, setSelectedHour] = useState(now.getHours().toString().padStart(2, '0'));
  const [selectedMinute, setSelectedMinute] = useState((Math.floor(now.getMinutes() / 5) * 5).toString().padStart(2, '0'));

  const [view, setView] = useState<"date" | "year">("date");
  
  const hourScrollRef = useRef<HTMLDivElement>(null);
  const minuteScrollRef = useRef<HTMLDivElement>(null);

  const slateBlue = "#294861";
  const rustOrange = "#BA4D21";

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const daysOfWeek = ["S", "M", "T", "W", "T", "F", "S"];
  
  const getDaysInMonth = (month: number, year: number) => {
    const date = new Date(year, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const days = getDaysInMonth(currentMonth, currentYear);
  const firstDayIndex = days[0].getDay();
  const emptyDays = Array(firstDayIndex).fill(null);
  const calendarGrid = [...emptyDays, ...days.map(d => d.getDate())];

  const years = Array.from({ length: 20 }, (_, i) => now.getFullYear() + i);
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minutes = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

  // Scroll automático para a hora e minuto selecionados ao abrir
  useEffect(() => {
    const scrollToSelected = (ref: React.RefObject<HTMLDivElement>, value: string, unit: string) => {
      if (ref.current) {
        const selectedElement = ref.current.querySelector(`[data-value="${value}"]`) as HTMLElement;
        if (selectedElement) {
          ref.current.scrollTop = selectedElement.offsetTop - (ref.current.clientHeight / 2) + (selectedElement.clientHeight / 2);
        }
      }
    };

    // Pequeno timeout para garantir que o DOM foi renderizado
    const timer = setTimeout(() => {
      scrollToSelected(hourScrollRef, selectedHour, 'h');
      scrollToSelected(minuteScrollRef, selectedMinute, 'm');
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const handlePrevMonth = () => {
    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
    if (prevMonthDate < new Date(now.getFullYear(), now.getMonth(), 1)) return;
    
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const isDayDisabled = (day: number) => {
    const checkDate = new Date(currentYear, currentMonth, day);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return checkDate < today;
  };

  const isHourDisabled = (hour: string) => {
    if (currentYear > now.getFullYear() || currentMonth > now.getMonth() || selectedDay > now.getDate()) return false;
    return parseInt(hour) < now.getHours();
  };

  const isMinuteDisabled = (minute: string) => {
    if (currentYear > now.getFullYear() || currentMonth > now.getMonth() || selectedDay > now.getDate() || parseInt(selectedHour) > now.getHours()) return false;
    return parseInt(minute) < now.getMinutes();
  };

  const handleConfirm = () => {
    const day = selectedDay.toString().padStart(2, '0');
    const month = (currentMonth + 1).toString().padStart(2, '0');
    const formattedDate = `${day}/${month}/${currentYear} ${selectedHour}:${selectedMinute}`;
    onConfirm(formattedDate);
  };

  return (
    <div className="bg-white rounded-lg shadow-[0_4px_24px_rgba(0,0,0,0.08)] border border-gray-100 flex flex-col overflow-hidden select-none w-[460px]">
      <div className="flex h-[320px]">
        <div className="flex-[1.5] p-5 flex flex-col relative border-r border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <button 
              onClick={() => setView(view === "date" ? "year" : "date")}
              className="flex items-center gap-2 text-[17px] font-medium hover:opacity-80 transition-opacity"
              style={{ color: slateBlue }}
            >
              {months[currentMonth]} {currentYear}
              {view === "date" ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-4 text-gray-400">
              <ChevronLeft 
                className={`w-5 h-5 ${currentMonth === now.getMonth() && currentYear === now.getFullYear() ? 'opacity-20 cursor-not-allowed' : 'cursor-pointer hover:text-gray-600'}`} 
                onClick={handlePrevMonth}
              />
              <ChevronRight className="w-5 h-5 cursor-pointer hover:text-gray-600" onClick={handleNextMonth} />
            </div>
          </div>

          {view === "date" && (
            <div className="animate-in fade-in duration-300">
              <div className="grid grid-cols-7 text-center text-[13px] font-medium text-gray-400 mb-4">
                {daysOfWeek.map((day, i) => <span key={i}>{day}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-y-2 text-center text-[15px]">
                {calendarGrid.map((day, index) => {
                  if (day === null) return <div key={`empty-${index}`} />;
                  const disabled = isDayDisabled(day);
                  const isSelected = day === selectedDay && !disabled;
                  return (
                    <div 
                      key={index} 
                      onClick={() => !disabled && setSelectedDay(day)}
                      className={`w-[32px] h-[32px] mx-auto flex items-center justify-center rounded-full transition-colors
                        ${disabled ? "text-gray-200 cursor-not-allowed" : isSelected ? "text-white shadow-sm" : "text-gray-500 hover:bg-gray-100 cursor-pointer"}
                      `}
                      style={{ backgroundColor: isSelected ? slateBlue : "" }}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === "year" && (
            <div className="grid grid-cols-4 gap-y-6 text-center text-[16px] overflow-y-auto pr-2 animate-in fade-in duration-300 [&::-webkit-scrollbar]:hidden">
              {years.map((year) => (
                <div 
                  key={year}
                  onClick={() => { setCurrentYear(year); setView("date"); }}
                  className={`py-1.5 px-2 rounded-full cursor-pointer font-medium transition-colors ${year === currentYear ? "text-white" : "hover:bg-gray-100"}`}
                  style={{ backgroundColor: year === currentYear ? slateBlue : "transparent", color: year === currentYear ? "white" : slateBlue }}
                >
                  {year}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 flex text-[15px] bg-slate-50/30">
          <div ref={hourScrollRef} className="w-1/2 flex flex-col overflow-y-auto border-r border-gray-100 no-scrollbar [&::-webkit-scrollbar]:hidden scroll-smooth">
            {hours.map((hour) => {
              const disabled = isHourDisabled(hour);
              return (
                <div 
                  key={hour}
                  data-value={hour}
                  onClick={() => !disabled && setSelectedHour(hour)}
                  className={`py-3 shrink-0 text-center transition-colors ${disabled ? "text-gray-200 cursor-not-allowed" : selectedHour === hour ? "bg-white shadow-sm font-bold" : "cursor-pointer hover:bg-white"}`}
                  style={{ color: !disabled && selectedHour === hour ? rustOrange : "" }}
                >
                  {hour}h
                </div>
              );
            })}
          </div>
          <div ref={minuteScrollRef} className="w-1/2 flex flex-col overflow-y-auto no-scrollbar [&::-webkit-scrollbar]:hidden scroll-smooth">
            {minutes.map((minute) => {
              const disabled = isMinuteDisabled(minute);
              return (
                <div 
                  key={minute}
                  data-value={minute}
                  onClick={() => !disabled && setSelectedMinute(minute)}
                  className={`py-3 shrink-0 text-center transition-colors ${disabled ? "text-gray-200 cursor-not-allowed" : selectedMinute === minute ? "bg-white shadow-sm font-bold" : "cursor-pointer hover:bg-white"}`}
                  style={{ color: !disabled && selectedMinute === minute ? rustOrange : "" }}
                >
                  {minute}m
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="px-6 py-4 border-t border-gray-100 flex justify-between items-center bg-white">
        <button onClick={onCancel} className="text-[13px] font-bold text-gray-400 hover:text-gray-600 transition-colors">CANCELAR</button>
        <button onClick={handleConfirm} className="text-[15px] font-bold hover:opacity-80 transition-opacity" style={{ color: rustOrange }}>OK</button>
      </div>
    </div>
  );
}
