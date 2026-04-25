import { useState } from 'react';
import { Settings2, AlertTriangle, Gauge } from 'lucide-react';
import { mockConfig } from '@/mocks/config';
import { useUIStore } from '@/store';
import { cn } from '@/lib/cn';
import { Switch } from '@/components/ui/switch';

export function DevToolbar() {
  const { devToolsOpen, toggleDevTools } = useUIStore();
  const [latency, setLatency] = useState(mockConfig.latencyMs);
  const [failureRate, setFailureRate] = useState(mockConfig.failureRate * 100);

  const applyLatency = (v: number) => {
    setLatency(v);
    mockConfig.latencyMs = v;
  };

  const applyFailureRate = (v: number) => {
    setFailureRate(v);
    mockConfig.failureRate = v / 100;
  };

  return (
    <div className="fixed bottom-4 left-4 z-[90]">
      {devToolsOpen && (
        <div className="mb-2 rounded-xl border border-gray-200 bg-white shadow-xl p-4 w-72 animate-fade-in">
          <div className="flex items-center gap-2 mb-4">
            <Gauge className="h-4 w-4 text-brand-600" />
            <span className="text-sm font-semibold text-gray-900">Dev Controls</span>
            <span className="ml-auto text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Mock API</span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-gray-600 font-medium">Latency</label>
                <span className="text-xs text-gray-400">{latency}ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={3000}
                step={50}
                value={latency}
                onChange={(e) => applyLatency(Number(e.target.value))}
                className="w-full h-1.5 accent-brand-600"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                <span>0ms</span><span>3000ms</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-gray-600 font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 text-amber-500" />
                  Failure Rate
                </label>
                <span className="text-xs text-gray-400">{failureRate}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={failureRate}
                onChange={(e) => applyFailureRate(Number(e.target.value))}
                className="w-full h-1.5 accent-red-500"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                <span>0%</span><span>100%</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <span className="text-xs text-gray-600">Simulate failures</span>
              <Switch
                checked={failureRate > 0}
                onCheckedChange={(v) => applyFailureRate(v ? 30 : 0)}
              />
            </div>
          </div>
        </div>
      )}

      <button
        onClick={toggleDevTools}
        className={cn(
          'rounded-full w-10 h-10 flex items-center justify-center shadow-lg border transition-all',
          devToolsOpen
            ? 'bg-brand-600 text-white border-brand-700'
            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300',
        )}
        title="Dev Tools"
      >
        <Settings2 className="h-4 w-4" />
      </button>
    </div>
  );
}
