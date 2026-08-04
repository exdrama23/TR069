import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Cpu,
  Code,
  Download,
  Trash2,
  Search,
  ChevronRight,
  ArrowLeft,
  MoreVertical
} from 'lucide-react';
import { DeleteModal, tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName } from '../../shared';

interface FileItem {
  id: string;
  name: string;
  size: string;
  date: string;
  version?: string;
  author: string;
}

export interface CategoryData {
  id: string;
  title: string;
  description: string;
  color: string;
  target: string;
  icon: React.ReactNode;
  files: FileItem[];
}

interface Props {
  category: CategoryData;
}

const CategoryFilesView: React.FC<Props> = ({ category }) => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<FileItem[]>(category.files);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ fileId: string; fileName: string } | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);

  const filteredFiles = files.filter(f =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.author.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setFiles(prev => prev.filter(f => f.id !== deleteTarget.fileId));
            setDeleteTarget(null);
          }
        }}
        title="Excluir Arquivo?"
        message={`O arquivo "${deleteTarget?.fileName || ''}" será removido permanentemente. Esta ação não pode ser desfeita.`}
      />

      <button
        onClick={() => navigate('/files')}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors font-bold text-xs uppercase"
      >
        <ArrowLeft size={16} /> Voltar para Pastas
      </button>

      {selectedFile ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
          <div className="p-6 border-b border-slate-100 flex items-center gap-4" style={{ borderLeft: `6px solid ${category.color}` }}>
            <button
              onClick={() => setSelectedFile(null)}
              className="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-500"
              title="Voltar"
            >
              <ChevronRight className="rotate-180" size={20} />
            </button>
            <div className="p-1.5 rounded-lg text-white" style={{ backgroundColor: category.color }}>
              {category.icon}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">{selectedFile.name}</h2>
              <p className="text-sm text-slate-500">{selectedFile.name.split('.').pop()} file</p>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Categoria</span>
                <p className="text-sm font-semibold text-slate-700 mt-1">{category.title}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tamanho</span>
                <p className="text-sm font-semibold text-slate-700 mt-1">{selectedFile.size}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Versão</span>
                <p className="text-sm font-semibold text-slate-700 mt-1">
                  {selectedFile.version ? (
                    <span className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                      v{selectedFile.version}
                    </span>
                  ) : '---'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data de Modificação</span>
                <p className="text-sm font-semibold text-slate-700 mt-1">{selectedFile.date}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Autor</span>
                <p className="text-sm font-semibold text-slate-700 mt-1">
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 uppercase">
                      {selectedFile.author[0]}
                    </div>
                    <span className="text-xs font-semibold text-slate-700">{selectedFile.author}</span>
                  </div>
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Público-alvo</span>
                <p className="text-sm font-semibold text-slate-700 mt-1">{category.target}</p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Descrição</span>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{category.description}</p>
            </div>
          </div>

          <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center gap-2">
            <button className="flex items-center gap-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors shadow-sm font-bold text-xs uppercase">
              <Download size={16} /> Baixar Arquivo
            </button>
            <button
              onClick={() => { setDeleteTarget({ fileId: selectedFile.id, fileName: selectedFile.name }); setSelectedFile(null); }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 transition-colors font-bold text-xs uppercase"
            >
              <Trash2 size={16} /> Excluir
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={tableContainerClassName}>
            <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ borderLeft: `6px solid ${category.color}` }}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="p-1.5 rounded-lg text-white" style={{ backgroundColor: category.color }}>
                    {category.icon}
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">{category.title}</h2>
                </div>
                <p className="text-sm text-slate-500">{category.description}</p>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  placeholder="Buscar nesta pasta..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full md:w-64 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                />
              </div>
            </div>

            <div className={tableWrapperClassName}>
              <table className={tableClassName}>
                <thead className={tableHeaderRowClassName}>
                  <tr>
                    <th className={tableHeaderCellClassName}>Nome do Arquivo</th>
                    <th className={tableHeaderCellClassName}>Tamanho</th>
                    <th className={tableHeaderCellClassName}>Versão</th>
                    <th className={tableHeaderCellClassName}>Data de Modificação</th>
                    <th className={tableHeaderCellClassName}>Autor</th>
                    <th className={tableHeaderCellClassName + ' text-right'}>Ações</th>
                  </tr>
                </thead>
                <tbody className={tableBodyClassName}>
                  {filteredFiles.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={tableCellClassName + ' py-12 text-center text-slate-400'}>
                        Nenhum arquivo encontrado nesta pasta.
                      </td>
                    </tr>
                  ) : (
                    filteredFiles.map((file) => (
                      <tr key={file.id} className={tableRowClassName} onClick={() => setSelectedFile(file)}>
                        <td className={tableCellClassName}>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-100 rounded-lg text-slate-600 group-hover:bg-white group-hover:shadow-sm transition-all">
                              {category.id === 'firmwares' ? <Cpu size={18} /> :
                               category.id === 'scripts' ? <Code size={18} /> : <FileText size={18} />}
                            </div>
                            <div>
                              <span className="font-bold text-slate-700 text-sm block">{file.name}</span>
                              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">
                                {file.name.split('.').pop()} file
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className={tableCellClassName + ' text-xs font-semibold text-slate-500'}>{file.size}</td>
                        <td className={tableCellClassName}>
                          {file.version ? (
                            <span className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                              v{file.version}
                            </span>
                          ) : (
                            <span className="text-slate-300">---</span>
                          )}
                        </td>
                        <td className={tableCellClassName + ' text-xs font-semibold text-slate-500'}>{file.date}</td>
                        <td className={tableCellClassName}>
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 uppercase">
                              {file.author[0]}
                            </div>
                            <span className="text-xs font-semibold text-slate-700">{file.author}</span>
                          </div>
                        </td>
                        <td className={tableCellClassName + ' text-right'}>
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => { e.stopPropagation(); }}
                              className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all"
                              title="Baixar Arquivo"
                            >
                              <Download size={18} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); setDeleteTarget({ fileId: file.id, fileName: file.name }); }}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                              title="Excluir"
                            >
                              <Trash2 size={18} />
                            </button>
                            <button
                              onClick={(e) => e.stopPropagation()}
                              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                            >
                              <MoreVertical size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CategoryFilesView;
