function syncStatusBarTheme(isDark) {
      const color = isDark ? '#0f172a' : '#1e3a8a';
      const metaTheme = document.getElementById('themeColorMeta');
      const metaMain = document.getElementById('themeMeta');
      if (metaTheme) metaTheme.setAttribute('content', color);
      if (metaMain) metaMain.setAttribute('content', color);
    }

    function updateNativeStatusBar() {
      const isDark = document.documentElement.classList.contains('dark');
      const appSection = document.getElementById('mainAppSection');
      const isAppOpen = appSection && appSection.style.display !== 'none';
      const isMobile = window.innerWidth < 768;

      let barColor = isDark ? '#070B14' : '#F4F7FB';
      let iosStyle = isDark ? 'black-translucent' : 'default';

      if (isAppOpen && isMobile && currentActiveTab === 'dashboard') {
        barColor = '#0f172a';
        iosStyle = 'black-translucent';
      } else if (!isAppOpen && isMobile) {
        barColor = isDark ? '#070B14' : '#ffffff';
        iosStyle = isDark ? 'black-translucent' : 'default';
      }

      const meta = document.getElementById('themeMeta');
      if (meta) meta.setAttribute('content', barColor);

      const metaTheme = document.getElementById('themeColorMeta');
      if (metaTheme) metaTheme.setAttribute('content', barColor);

      const iosMeta = document.getElementById('iosStatusBarMeta');
      if (iosMeta) iosMeta.setAttribute('content', iosStyle);

      const fill = document.getElementById('nativeStatusBarFill');
      if (fill) fill.style.backgroundColor = barColor;
    }
