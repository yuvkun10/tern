Pod::Spec.new do |s|
  s.name = 'TernAssistant'
  s.version = '1.0.0'
  s.summary = 'System chat and local tools'
  s.author = 'Yuvraj Kunwar'
  s.homepage = 'https://github.com/yuvkun10/tern'
  s.license = 'MIT'
  s.platform = :ios, '27.0'
  s.swift_version = '5.10'
  s.source = { :git => 'https://github.com/yuvkun10/tern.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
