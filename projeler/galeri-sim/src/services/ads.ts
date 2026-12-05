/* Reklam sağlayıcı arayüzü. Android'de AdMob, web'de H5 Games Ads ya da portal SDK'sı (M3).
   Şimdilik geliştirme için sahte sağlayıcı: 3 sn'lik test reklamı. Ödül yalnızca show() true dönerse verilir. */

export interface AdProvider {
  available(): boolean;
  /** true: reklam sonuna kadar izlendi, ödül verilebilir */
  show(placement: string, onTick?: (left: number) => void): Promise<boolean>;
}

export const mockAds: AdProvider = {
  available: () => true,
  show: (_placement, onTick) =>
    new Promise((resolve) => {
      let left = 3;
      onTick?.(left);
      const id = setInterval(() => {
        left--;
        onTick?.(left);
        if (left <= 0) { clearInterval(id); resolve(true); }
      }, 1000);
    })
};

export const ads: AdProvider = mockAds;
