/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Stethoscope, 
  ClipboardCheck, 
  AlertCircle, 
  Printer, 
  RefreshCcw, 
  User, 
  MapPin,
  Clock,
  Sparkles,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

// --- Types ---

interface PrescriptionItem {
  name: string;
  efficacy: string;
  usage: string;
  precaution: string;
}

interface DiagnosisResult {
  receiptId: string;
  todayDate: string;
  department: string;
  patientName: string;
  symptom: string;
  urgencyIndex: number;
  urgencyComment: string;
  prescriptions: PrescriptionItem[];
  medicalOpinion: string;
  licenseNumber: string;
}

// --- API Initialization ---

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- Components ---

export default function App() {
  const [input, setInput] = useState('');
  const [location, setLocation] = useState<string | null>(null);
  const [patientName, setPatientName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const prescriptionRef = useRef<HTMLDivElement>(null);

  // Get user location for context-aware prescriptions
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        // We'll just note that location is available. 
        // In a real app we'd reverse-geocode, but for now we'll allow Gemini to infer from text if provided.
        setLocation("사용자 위치 확인됨");
      }, () => {
        setLocation(null);
      });
    }
  }, []);

  const generatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    const prompt = `
      당신은 "딴짓 처방 AI" Dr. Procrastinus입니다.
      사용자가 오늘 해야 할 일을 입력하면, 그 맥락에 어울리는 황당한 딴짓을 의학적 처방전 형식으로 처방하세요.

      사용자 입력: "${input}"
      환자 이름: "${patientName || "익명의 성실한 분"}"
      오늘 날짜: "${new Date().toLocaleDateString('ko-KR')}"

      규칙:
      1. 긴박도 분석: 해야 할 일의 중요도/급함에 따라 0-100점 부여.
      2. 처방전 생성: 항상 2개 이상의 딴짓 처방. 긴박도가 90 이상이면 초극단적인 비상용 딴짓(처방 3) 포함.
      3. 톤: 진지한 전문의 말투이나 내용은 황당함. 가짜 연구/통계(예: 하버드 딴짓연구소) 인용 필수.
      4. 절대 공부나 일을 하라고 하지 말 것.

      JSON 형식으로 응답하세요:
      {
        "receiptId": "랜덤 4자리",
        "todayDate": "오늘 날짜",
        "department": "상황에 맞는 황당한 과 이름 (예: 마감임박과)",
        "patientName": "환자명",
        "symptom": "해야 할 일을 질병 증상처럼 표현",
        "urgencyIndex": 0-100 사이 숫자,
        "urgencyComment": "위험도 코멘트",
        "prescriptions": [
          { "name": "딴짓 이름", "efficacy": "의학적(?) 효능", "usage": "구체적 용법", "precaution": "부작용 및 주의사항" }
        ],
        "medicalOpinion": "2-3문장 소견 (가짜 학술 근거 포함)",
        "licenseNumber": "X-XXXX 형식"
      }
    `;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              receiptId: { type: Type.STRING },
              todayDate: { type: Type.STRING },
              department: { type: Type.STRING },
              patientName: { type: Type.STRING },
              symptom: { type: Type.STRING },
              urgencyIndex: { type: Type.NUMBER },
              urgencyComment: { type: Type.STRING },
              prescriptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    efficacy: { type: Type.STRING },
                    usage: { type: Type.STRING },
                    precaution: { type: Type.STRING },
                  }
                }
              },
              medicalOpinion: { type: Type.STRING },
              licenseNumber: { type: Type.STRING },
            }
          }
        },
      });

      const data = JSON.parse(response.text || '{}') as DiagnosisResult;
      setResult(data);
      
      // Auto-scroll to result
      setTimeout(() => {
        prescriptionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

    } catch (err) {
      console.error(err);
      setError("진료 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetDiagnosis = () => {
    setResult(null);
    setInput('');
    setError(null);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#E2E2D5] text-[#1A1A1A] font-sans selection:bg-[#D1D1C4]/30">
      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 bg-[#FDFCF8]/90 backdrop-blur-md border-b border-[#D1D1C4]">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#1A1A1A] rounded-sm">
              <Stethoscope className="w-5 h-5 text-[#FDFCF8]" />
            </div>
            <span className="font-bold text-xl tracking-tight text-[#1A1A1A]">
              Dr. <span className="font-serif italic font-black">Procrastinus</span>
            </span>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-mono text-[#666] uppercase tracking-widest hidden sm:flex">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> {new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="w-1 h-1 bg-[#B1B1A5] rounded-full" />
            <span>MEDICAL RECORDS OFFICE</span>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8 md:py-16">
        {/* Hero Section */}
        <header className="mb-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1A1A1A]/5 text-[#1A1A1A] text-[10px] font-bold uppercase tracking-widest mb-4 border border-[#1A1A1A]/10"
          >
            <Sparkles className="w-3 h-3" />
            <span>공식 딴짓 전문의 상시 대기 중</span>
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-black text-[#1A1A1A] mb-4 tracking-tighter leading-tight font-serif italic">
            무계획적인 딴짓은 <br className="hidden sm:block" />
            위험합니다.
          </h1>
          <p className="text-base text-[#666] max-w-xl mx-auto leading-relaxed">
            중요한 일을 앞두고 계신가요? <br className="hidden sm:block"/>
            Dr. Procrastinus가 당신의 도피를 체계화하고 의학적으로 정당화해 드립니다.
          </p>
        </header>

        {/* Consultation Form */}
        <section className="mb-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#FDFCF8] border border-[#D1D1C4] p-8 md:p-10 shadow-sm"
          >
            <form onSubmit={generatePrescription} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="block text-[11px] font-bold text-[#666] uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                    <User className="w-3 h-3" />
                    환자 성함
                  </label>
                  <input
                    type="text"
                    placeholder="이름을 입력하세요"
                    className="w-full px-0 py-2 border-b border-[#D1D1C4] bg-transparent focus:border-[#1A1A1A] outline-none transition-all placeholder:text-gray-300"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#666] uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                    <MapPin className="w-3 h-3" />
                    현재 위치
                  </label>
                  <input
                    type="text"
                    placeholder="예: 서울 강남구 세미나실"
                    className="w-full px-0 py-2 border-b border-[#D1D1C4] bg-transparent focus:border-[#1A1A1A] outline-none transition-all placeholder:text-gray-300"
                    value={location || ""}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#666] uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                  <ClipboardCheck className="w-3 h-3" />
                  해야 할 일 (진단 증상)
                </label>
                <textarea
                  required
                  placeholder="오늘 꼭 끝내야 하는 중요한 일이 무엇인가요?"
                  className="w-full px-4 py-4 border border-[#D1D1C4] bg-[#F5F5ED] focus:bg-white focus:border-[#1A1A1A] outline-none transition-all min-h-[100px] text-base resize-none"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-4 bg-[#1A1A1A] text-[#FDFCF8] font-bold uppercase tracking-[0.3em] text-sm overflow-hidden transition-all hover:bg-black active:scale-[0.99] disabled:opacity-50"
                >
                  <div className="flex items-center justify-center gap-2">
                    {isLoading ? (
                      <>
                        <RefreshCcw className="w-5 h-5 animate-spin" />
                        Diagnosing...
                      </>
                    ) : (
                      <>
                        처방전 발행하기
                        <ChevronRight className="w-5 h-5" />
                      </>
                    )}
                  </div>
                </button>
              </div>
            </form>

            <div className="mt-8 flex items-start gap-3 p-4 bg-[#F5F5ED] border border-dashed border-[#D1D1C4] text-[#888]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-[10px] leading-relaxed uppercase tracking-wider">
                <span className="font-bold text-[#666]">Caution:</span> 처방 없이 수행하는 무단 딴짓은 심각한 죄책감을 유발할 수 있습니다. 본 시스템을 통해 공식적으로 허가된 딴짓만을 수행하십시오.
              </p>
            </div>
          </motion.div>
        </section>

        {/* Prescription Display Area */}
        <div ref={prescriptionRef} className="print:m-0 print:p-0">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex items-center gap-3 mb-8"
              >
                <ShieldAlert className="w-5 h-5" />
                {error}
              </motion.div>
            )}

            {result && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 100 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="max-w-2xl mx-auto mb-20"
              >
                {/* Print Control */}
                <div className="flex justify-end gap-2 mb-4 print:hidden">
                  <button 
                    onClick={refreshDiagnosis}
                    className="p-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-gray-600 transition-colors"
                    title="재진단"
                  >
                    <RefreshCcw className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-gray-900 font-bold transition-colors"
                  >
                    <Printer className="w-5 h-5" />
                    처방전 출력
                  </button>
                </div>

                {/* THE RECEIPT */}
                <div className="bg-[#FDFCF8] shadow-2xl p-0 border border-[#D1D1C4] relative print:shadow-none min-h-[800px] flex flex-col">
                  {/* Decorative stamp/seal thing */}
                  <div className="absolute top-12 right-12 w-24 h-24 border-2 border-[#D32F2F]/40 rounded-full flex items-center justify-center text-[#D32F2F]/40 font-bold text-[10px] uppercase text-center -rotate-12 z-20 pointer-events-none">
                    PRO-CRAS<br/>TINUS<br/>OFFICIAL
                  </div>
                  
                  <div className="p-10 md:p-14 flex-grow flex flex-col">
                    {/* Header Box */}
                    <div className="border-2 border-[#1A1A1A] p-6 text-center mb-10">
                      <h2 className="text-2xl font-serif font-black tracking-tight text-gray-900 mb-1">
                        딴짓 처방전 <span className="font-normal opacity-70">(公式 處方箋)</span>
                      </h2>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Dr. Procrastinus 전문의 발행
                      </p>
                    </div>

                    <div className="flex justify-between border-b border-[#1A1A1A] pb-2 mb-8 font-mono text-[11px] text-[#1A1A1A]">
                      <div>📋 접수번호: #{result.receiptId}</div>
                      <div>📅 처방일: {result.todayDate}</div>
                      <div className="hidden sm:block">🏥 진료과: {result.department}</div>
                    </div>

                    <div className="space-y-6 mb-10">
                      <div>
                        <span className="text-[10px] font-bold text-[#888] uppercase tracking-wider block mb-1">👤 환자명</span>
                        <div className="text-base text-[#1A1A1A] pb-1 dotted-line">{result.patientName}</div>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#888] uppercase tracking-wider block mb-1">🔍 주증상</span>
                        <div className="text-base text-[#1A1A1A] pb-1 dotted-line italic">{result.symptom}</div>
                      </div>
                      <div>
                        <div className="flex justify-between items-end mb-1">
                          <span className="text-[10px] font-bold text-[#888] uppercase tracking-wider">⚠️ 긴박도 지수: {result.urgencyIndex} / 100</span>
                          <span className="text-[9px] font-black text-[#D32F2F] uppercase">{result.urgencyComment}</span>
                        </div>
                        <div className="h-3 w-full bg-[#EEE] rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${result.urgencyIndex}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                            className="h-full urgency-gradient" 
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex-grow space-y-8 mb-10">
                      <div className="flex items-center gap-4 text-sm font-black border-b border-[#1A1A1A] pb-1 uppercase tracking-widest">
                         Medication Prescribed
                      </div>
                      
                      {result.prescriptions.map((p, idx) => (
                        <div key={idx} className="relative pl-8">
                          <div className="absolute left-0 top-0 text-xl font-serif italic font-bold text-[#D32F2F]">Rx</div>
                          <div className="space-y-1">
                            <h4 className="text-base font-bold text-[#1A1A1A]">
                              [처방 {String(idx + 1).padStart(2, '0')}] {p.name}
                            </h4>
                            <div className="text-[12px] leading-relaxed text-[#444] space-y-1">
                              <p><span className="font-bold">▸ 효능:</span> {p.efficacy}</p>
                              <p><span className="font-bold">▸ 용법:</span> {p.usage}</p>
                              <p className="text-[#666] italic"><span className="font-bold not-italic">▸ 주의:</span> {p.precaution}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-[#F5F5ED] border border-dashed border-[#AAA] p-6 mb-10">
                      <p className="text-[10px] font-bold text-[#666] uppercase mb-2">Clinical Opinion</p>
                      <p className="text-[11px] leading-relaxed italic text-[#555]">
                        &quot;{result.medicalOpinion}&quot;
                      </p>
                    </div>

                    {/* Footer Area */}
                    <div className="pt-8 border-t border-[#1A1A1A] flex justify-between items-end">
                      <div className="w-2/3">
                        <p className="text-[9px] text-[#888] leading-tight">
                          본 처방전은 실제 의학적 효력이 없으며, 결과에 대한 책임은 전적으로 환자 본인에게 있습니다. <br/>
                          Dr. Procrastinus는 당신의 시험 실패, 마감 누락, 상사의 눈총에 대해 일절 책임지지 않습니다. <br/>
                          그러나 그 순간만큼은 당신이 가장 행복할 것임을 보장합니다.
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-[#1A1A1A] mb-1">Dr. Procrastinus (인)</p>
                        <p className="text-[10px] text-[#666] font-mono">License No. {result.licenseNumber}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Disclaimer */}
                <div className="mt-8 text-center px-4">
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest leading-relaxed">
                    Disclaimer: 본 처방전은 실제 의학적 효력이 없으며, 결과에 대한 책임은 전적으로 환자 본인에게 있습니다. <br/>
                    학업 성취도 하락, 업무 성과 미달, 등짝 스매싱 등에 대하여 본 병원은 일절 책임지지 않습니다.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-12 bg-[#D1D1C4] border-t border-[#B1B1A5]">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-sm text-[#1A1A1A] font-medium mb-1">
            딴짓은 죄가 아닙니다. 단지 처방이 필요할 뿐입니다.
          </p>
          <p className="text-[10px] text-[#666] uppercase tracking-[0.3em]">
            © 2026 DR. PROCRASTINUS MEDICAL LAB
          </p>
        </div>
      </footer>
    </div>
  );

  function refreshDiagnosis() {
    setResult(null);
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  }
}
