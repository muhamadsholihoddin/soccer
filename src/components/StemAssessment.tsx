import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Download, RotateCcw } from 'lucide-react';
import { STEM_QUESTIONS } from '../data/stemContent';

export const StemAssessment: React.FC = () => {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const stats = useMemo(() => {
    const total = STEM_QUESTIONS.length;
    const answeredCount = Object.keys(answers).length;
    let correctCount = 0;

    STEM_QUESTIONS.forEach((q) => {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    });

    const scorePct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    let rubricLabel = 'Belum Dinilai';
    if (answeredCount > 0) {
      if (scorePct >= 85) rubricLabel = 'Sangat Mahir (Analisis STEM Optimal)';
      else if (scorePct >= 65) rubricLabel = 'Cakap (Memahami Prinsip Inti)';
      else if (scorePct >= 40) rubricLabel = 'Berkembang (Perlu Latihan Konsep)';
      else rubricLabel = 'Perlu Pendampingan Konsep';
    }

    const pillarSummary = (
      ['Science', 'Technology', 'Engineering', 'Mathematics'] as const
    ).map((pillar) => {
      const qs = STEM_QUESTIONS.filter((q) => q.pillar === pillar);
      const correct = qs.filter((q) => answers[q.id] === q.correctIndex).length;
      return { pillar, correct, total: qs.length };
    });

    return {
      total,
      answeredCount,
      correctCount,
      scorePct,
      rubricLabel,
      pillarSummary
    };
  }, [answers]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => {
      if (prev[questionId] !== undefined) return prev;
      return { ...prev, [questionId]: optionIdx };
    });
  };

  const handleReset = () => {
    setAnswers({});
  };

  const handleExportCsv = () => {
    const rows = [
      ['No', 'Pilar STEM', 'Topik', 'Jawaban Dipilih', 'Kunci Benar', 'Status'],
      ...STEM_QUESTIONS.map((q, idx) => {
        const chosenIdx = answers[q.id];
        const chosenText =
          chosenIdx !== undefined ? q.options[chosenIdx] : 'Belum Dijawab';
        const correctText = q.options[q.correctIndex];
        const status =
          chosenIdx === undefined
            ? 'Kosong'
            : chosenIdx === q.correctIndex
            ? 'Benar'
            : 'Salah';
        return [
          String(idx + 1),
          q.pillar,
          q.topic,
          `"${chosenText.replace(/"/g, '""')}"`,
          `"${correctText.replace(/"/g, '""')}"`,
          status
        ];
      }),
      [],
      ['Skor Akhir', `${stats.scorePct}%`, 'Predikat Rubrik', stats.rubricLabel]
    ];

    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-asesmen-stem-pitch-lab.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="asesmen"
      className="py-12 border-t border-slate-200 bg-slate-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-sky-700 tracking-wide">
              04. Evaluasi &amp; Rubrik Pemahaman STEM
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1 text-balance">
              Asesmen Formatif Kinematika, Biomekanika &amp; Teknik Sepak Bola
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Ulangi Asesmen
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh Laporan CSV
            </button>
          </div>
        </div>

        {/* Summary Score Strip */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <div className="text-xs text-slate-500">Progres Pengerjaan</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-slate-900 mt-0.5">
                {stats.answeredCount} / {stats.total} Soal
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Skor Ketepatan</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-sky-700 mt-0.5">
                {stats.scorePct}% ({stats.correctCount} Benar)
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Capaian Rubrik STEM</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                {stats.rubricLabel}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            {stats.pillarSummary.map((item) => (
              <div key={item.pillar} className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-600">{item.pillar}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {item.correct}/{item.total} Benar
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Questions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STEM_QUESTIONS.map((q, index) => {
            const chosenIdx = answers[q.id];
            const isAnswered = chosenIdx !== undefined;
            const isCorrect = chosenIdx === q.correctIndex;

            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span>
                      Soal {index + 1} · {q.pillar} · {q.topic}
                    </span>
                    {isAnswered && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Benar
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            Kurang Tepat
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-snug mb-4">
                    {q.prompt}
                  </h3>

                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isThisChosen = chosenIdx === optIdx;
                      const isThisCorrect = q.correctIndex === optIdx;

                      let btnStyle =
                        'border-slate-200 bg-white text-slate-800 hover:bg-slate-50';
                      if (isAnswered) {
                        if (isThisCorrect) {
                          btnStyle =
                            'border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold';
                        } else if (isThisChosen && !isThisCorrect) {
                          btnStyle =
                            'border-rose-600 bg-rose-50 text-rose-950';
                        } else {
                          btnStyle = 'border-slate-200 bg-white text-slate-500 opacity-75';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`w-full text-left px-3.5 py-2.5 text-xs sm:text-sm rounded-lg border transition-colors ${
                            !isAnswered ? 'cursor-pointer' : 'cursor-default'
                          } ${btnStyle}`}
                        >
                          <span className="font-mono font-semibold mr-2">
                            {['A', 'B', 'C'][optIdx]}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isAnswered && (
                  <div className="mt-4 pt-3 border-t border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">
                      Pembahasan Ilmiah:{' '}
                    </span>
                    {q.explanation}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
