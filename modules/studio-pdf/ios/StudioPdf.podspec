Pod::Spec.new do |s|
  s.name           = 'StudioPdf'
  s.version        = '1.0.0'
  s.summary        = 'Leitura local de páginas PDF'
  s.description    = 'Renderiza páginas sob demanda para o Estúdio Musical.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.framework = 'PDFKit'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
