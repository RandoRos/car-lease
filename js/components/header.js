(function (CL) {
  CL.components.renderHeader = function () {
    return `
      <header class="mb-6 md:mb-8 flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <h1 class="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
            Vehicle Configurator &amp; Lease Calculator
          </h1>
          <p class="text-gray-500 mt-2 text-base md:text-lg">
            Select your model, customize options, and instantly calculate your estimated monthly lease.
          </p>
          <p class="text-xs text-gray-400 mt-2">
            Shortcuts: <kbd class="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">1</kbd>/<kbd class="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">2</kbd>/<kbd class="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">3</kbd> preset ·
            <kbd class="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">R</kbd> reset
          </p>
        </div>
        <button type="button" data-action="reset" title="Reset everything to defaults (shortcut: R)"
          class="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-200 rounded-full hover:border-blue-400 hover:text-blue-600 transition-all duration-200">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M4 4v6h6M20 20v-6h-6M20 8a8 8 0 00-14.9-2M4 16a8 8 0 0014.9 2"></path>
          </svg>
          Reset
        </button>
      </header>
    `;
  };
})(window.CarLease);
