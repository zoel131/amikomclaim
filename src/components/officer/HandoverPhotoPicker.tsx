import React from 'react';
import { SAMPLE_HANDOVER_PHOTOS } from '../../data/seedData';
import { PhotoCapturePicker } from '../common/PhotoCapturePicker';

interface HandoverPhotoPickerProps {
  value: string;
  onChange: (dataUrlOrPath: string) => void;
}

export const HandoverPhotoPicker: React.FC<HandoverPhotoPickerProps> = ({
  value,
  onChange,
}) => {
  return (
    <PhotoCapturePicker
      value={value}
      onChange={onChange}
      accent="emerald"
      layout="horizontal"
      allowClear
      cameraTitle="Ambil Foto Langsung di Pos Penyerahan"
      emptyLabel="Belum ada foto bukti penyerahan"
      previewCaption="Pratinjau foto yang akan disimpan bersama data penyerahan dan arsip Barang Sudah Diambil."
      sampleOptions={SAMPLE_HANDOVER_PHOTOS}
    />
  );
};
