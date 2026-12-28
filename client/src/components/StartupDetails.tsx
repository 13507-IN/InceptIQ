import React from 'react';
import groups from '../lib/startupFields.json';

interface Props {
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  searchEnabled: boolean;
}

export default function StartupDetails({ values, onChange, searchEnabled }: Props) {
  return <>{groups.map(({ title, fields }) => (
    <details key={title} className="border-t border-gray-700 py-4">
      <summary className="cursor-pointer text-gray-100 font-medium">{title}</summary>
      {title === 'Pricing and costs' && <p className="mt-3 text-sm text-gray-300">
        Use {values.currency || 'INR'} throughout. For one-time sales, use a typical order per buyer.
        Leave unknowns blank. Financial inputs here stay out of public links and team copies.
      </p>}
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        {fields.map(field => {
          const { key, label, kind, hint, options } = field;
          if (key === 'searchTopic' && !searchEnabled) return null;
          const numeric = ['money', 'percent', 'count'].includes(kind || '');
          const props = {
            id: 'advanced-' + key, name: key, value: values[key] ?? '',
            className: 'block w-full min-w-0 mt-2 px-3 py-3 text-sm bg-gray-900 text-white border border-gray-700 rounded-lg focus:border-blue-400 placeholder-gray-400',
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(key, e.target.value)
          };
          return <label key={key} className={'text-sm text-gray-300 min-w-0 ' + (kind === 'long' || key === 'searchTopic' ? 'sm:col-span-2' : '')}>
            {label}
            {options ? <select {...props}>
              <option value="">{key === 'currency' ? 'INR (default)' : 'Select if known'}</option>
              {options.map(option => <option key={option}>{option}</option>)}
            </select> : kind === 'long' ? <textarea {...props} rows={3} maxLength={1200} placeholder={hint} />
              : numeric ? <input {...props} type="number" step={kind === 'count' ? 1 : 'any'} min={0}
                max={kind === 'percent' ? 100 : 1e12} />
              : <input {...props} maxLength={300} placeholder={hint} />}
            {key === 'searchTopic' && <span className="block mt-2 text-xs">Entering a topic sends it to Tavily for web search. Use only public information.</span>}
            {key === 'currency' && <span className="block mt-2 text-xs">Changing currency relabels amounts without converting them.</span>}
          </label>;
        })}
      </div>
    </details>
  ))}</>;
}
