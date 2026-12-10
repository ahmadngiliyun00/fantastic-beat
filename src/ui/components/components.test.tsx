// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { triggerBack } from '../../app/router';
import {
  DaftarTab,
  Dialog,
  DialogKonfirmasi,
  PilihanSegmen,
  Sakelar,
  Slider,
  StatusDaftar,
  Tombol,
} from './index';

let wadah: HTMLElement | null = null;

function pasang(vnode: preact.ComponentChild): HTMLElement {
  wadah = document.createElement('div');
  document.body.appendChild(wadah);
  act(() => render(vnode, wadah as HTMLElement));
  return wadah;
}

afterEach(() => {
  if (wadah) {
    act(() => render(null, wadah as HTMLElement));
    wadah.remove();
    wadah = null;
  }
  document.body.innerHTML = '';
});

describe('Tombol', () => {
  it('memanggil onClick dan memakai elemen button asli', () => {
    const klik = vi.fn();
    const el = pasang(<Tombol onClick={klik}>Main</Tombol>);
    const tombol = el.querySelector('button') as HTMLButtonElement;
    expect(tombol.type).toBe('button');
    tombol.click();
    expect(klik).toHaveBeenCalledTimes(1);
  });

  it('tombol Segera hadir memakai aria-disabled, tidak bisa difokus, dan tidak melakukan apa pun', () => {
    const klik = vi.fn();
    const el = pasang(
      <Tombol segeraHadir onClick={klik}>
        YouTube Music
      </Tombol>,
    );
    const tombol = el.querySelector('button') as HTMLButtonElement;
    expect(tombol.getAttribute('aria-disabled')).toBe('true');
    expect(tombol.tabIndex).toBe(-1);
    tombol.click();
    expect(klik).not.toHaveBeenCalled();
  });

  it('tombol nonaktif tidak memanggil onClick', () => {
    const klik = vi.fn();
    const el = pasang(
      <Tombol disabled onClick={klik}>
        Main
      </Tombol>,
    );
    (el.querySelector('button') as HTMLButtonElement).click();
    expect(klik).not.toHaveBeenCalled();
  });
});

describe('Sakelar', () => {
  it('berperan switch dan membalik nilai saat diklik', () => {
    const ubah = vi.fn();
    const el = pasang(<Sakelar label="Efek kilat" nyala={false} onUbah={ubah} />);
    const sakelar = el.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(sakelar.getAttribute('aria-checked')).toBe('false');
    expect(sakelar.getAttribute('aria-labelledby')).toBeTruthy();
    sakelar.click();
    expect(ubah).toHaveBeenCalledWith(true);
  });
});

describe('Slider', () => {
  it('memiliki label terhubung, aria-valuetext, dan mengirim angka saat digeser', () => {
    const ubah = vi.fn();
    const el = pasang(
      <Slider
        label="Offset audio"
        nilai={12}
        min={-300}
        max={300}
        langkah={1}
        format={(v) => `${v} ms`}
        onUbah={ubah}
      />,
    );
    const input = el.querySelector('input') as HTMLInputElement;
    const label = el.querySelector('label') as HTMLLabelElement;
    expect(label.htmlFor).toBe(input.id);
    expect(input.getAttribute('aria-valuetext')).toBe('12 ms');
    input.value = '40';
    act(() => {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(ubah).toHaveBeenCalledWith(40);
  });
});

describe('PilihanSegmen', () => {
  it('grup radio dengan panah kanan memilih opsi berikutnya', () => {
    const ubah = vi.fn();
    const el = pasang(
      <PilihanSegmen
        ariaLabel="Jumlah lajur"
        nilai={4}
        onUbah={ubah}
        opsi={[
          { nilai: 4, label: '4 lajur' },
          { nilai: 5, label: '5 lajur' },
        ]}
      />,
    );
    const grup = el.querySelector('[role="radiogroup"]') as HTMLElement;
    const radio = [...el.querySelectorAll('[role="radio"]')] as HTMLButtonElement[];
    expect(radio.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(radio.map((r) => r.tabIndex)).toEqual([0, -1]);
    act(() => {
      grup.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(ubah).toHaveBeenCalledWith(5);
  });
});

describe('DaftarTab', () => {
  const tabs = [
    { id: 'bawaan', label: 'Bawaan' },
    { id: 'lokal', label: 'Lokal' },
    { id: 'youtube', label: 'YouTube Music', segeraHadir: true },
  ];

  it('panah kanan berpindah ke tab aktif berikutnya dan melompati tab Segera hadir', () => {
    const ganti = vi.fn();
    const el = pasang(
      <DaftarTab tabs={tabs} aktif="lokal" onGanti={ganti} ariaLabel="Sumber lagu" awalan="uji" />,
    );
    const daftar = el.querySelector('[role="tablist"]') as HTMLElement;
    act(() => {
      daftar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(ganti).toHaveBeenCalledWith('bawaan');
  });

  it('tab Segera hadir tidak bisa dipilih dan memuat labelnya', () => {
    const ganti = vi.fn();
    const el = pasang(
      <DaftarTab tabs={tabs} aktif="bawaan" onGanti={ganti} ariaLabel="Sumber lagu" awalan="uji" />,
    );
    const youtube = el.querySelector('#uji-tab-youtube') as HTMLButtonElement;
    expect(youtube.getAttribute('aria-disabled')).toBe('true');
    expect(youtube.textContent).toContain('Segera hadir');
    youtube.click();
    expect(ganti).not.toHaveBeenCalled();
  });
});

describe('StatusDaftar', () => {
  const dasar = { teksMemuat: 'Memuat playlist', teksKosong: 'Belum ada playlist.' };

  it('memuat: teks pekerjaan dan tepat tiga baris kerangka', () => {
    const el = pasang(<StatusDaftar {...dasar} status="memuat" />);
    expect(el.textContent).toContain('Memuat playlist');
    expect(el.querySelectorAll('.kerangka')).toHaveLength(3);
  });

  it('kosong: satu kalimat dan satu aksi yang berfungsi', () => {
    const aksi = vi.fn();
    const el = pasang(
      <StatusDaftar
        {...dasar}
        status="kosong"
        aksiKosong={{ label: 'Muat ulang', onKlik: aksi }}
      />,
    );
    expect(el.textContent).toContain('Belum ada playlist.');
    (el.querySelector('button') as HTMLButtonElement).click();
    expect(aksi).toHaveBeenCalled();
  });

  it('galat: pesan, tombol Coba lagi, dan isi lama tetap tampil bila diminta', () => {
    const ulang = vi.fn();
    const el = pasang(
      <StatusDaftar
        {...dasar}
        status="galat"
        teksGalat="Spotify tidak bisa dihubungi."
        onCobaLagi={ulang}
        isiLamaTampil
      >
        <p>Isi lama</p>
      </StatusDaftar>,
    );
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Spotify tidak bisa dihubungi.',
    );
    expect(el.textContent).toContain('Isi lama');
    (el.querySelector('button') as HTMLButtonElement).click();
    expect(ulang).toHaveBeenCalled();
  });

  it('siap: hanya isi', () => {
    const el = pasang(
      <StatusDaftar {...dasar} status="siap">
        <p>Daftar</p>
      </StatusDaftar>,
    );
    expect(el.textContent).toBe('Daftar');
  });
});

describe('Dialog', () => {
  it('berperan dialog modal bernama judulnya dan memberi fokus ke kontrol pertama', () => {
    const el = pasang(
      <Dialog judul="Simpan permainan" onTutup={() => undefined} aksi={<Tombol>Batal</Tombol>}>
        <p>Isi</p>
      </Dialog>,
    );
    const dialog = el.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const judul = document.getElementById(dialog.getAttribute('aria-labelledby') as string);
    expect(judul?.textContent).toBe('Simpan permainan');
    expect(document.activeElement?.textContent).toBe('Batal');
  });

  it('Escape menutup dan aksi Kembali (tombol B, gestur Android) menutup lewat penangan terdaftar', () => {
    const tutup = vi.fn();
    const el = pasang(<Dialog judul="Uji" onTutup={tutup} aksi={<Tombol>Oke</Tombol>} />);
    const dialog = el.querySelector('[role="dialog"]') as HTMLElement;
    act(() => {
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tutup).toHaveBeenCalledTimes(1);
    expect(triggerBack()).toBe(true);
    expect(tutup).toHaveBeenCalledTimes(2);
  });

  it('mengembalikan fokus ke pemicu saat ditutup', () => {
    const pemicu = document.createElement('button');
    pemicu.textContent = 'Pemicu';
    document.body.appendChild(pemicu);
    pemicu.focus();
    const wadahDialog = document.createElement('div');
    document.body.appendChild(wadahDialog);
    act(() =>
      render(
        <Dialog judul="Uji" onTutup={() => undefined} aksi={<Tombol>Oke</Tombol>} />,
        wadahDialog,
      ),
    );
    expect(document.activeElement?.textContent).toBe('Oke');
    act(() => render(null, wadahDialog));
    expect(document.activeElement).toBe(pemicu);
  });

  it('Tab dari kontrol terakhir kembali ke kontrol pertama', () => {
    const el = pasang(
      <Dialog
        judul="Uji"
        onTutup={() => undefined}
        aksi={
          <>
            <Tombol>Satu</Tombol>
            <Tombol>Dua</Tombol>
          </>
        }
      />,
    );
    const tombol = [...el.querySelectorAll('button')] as HTMLButtonElement[];
    tombol[1]?.focus();
    const dialog = el.querySelector('[role="dialog"]') as HTMLElement;
    act(() => {
      dialog.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
      );
    });
    expect(document.activeElement).toBe(tombol[0]);
  });
});

describe('DialogKonfirmasi', () => {
  it('fokus awal di Batal dan Ya menjalankan aksi', () => {
    const ya = vi.fn();
    const batal = vi.fn();
    const el = pasang(
      <DialogKonfirmasi
        judul="Hapus simpanan?"
        isi="Simpanan ini tidak bisa dikembalikan."
        labelYa="Hapus"
        bahaya
        onYa={ya}
        onBatal={batal}
      />,
    );
    expect(document.activeElement?.textContent).toBe('Batal');
    const hapus = [...el.querySelectorAll('button')].find(
      (b) => b.textContent === 'Hapus',
    ) as HTMLButtonElement;
    hapus.click();
    expect(ya).toHaveBeenCalled();
    expect(batal).not.toHaveBeenCalled();
  });
});
